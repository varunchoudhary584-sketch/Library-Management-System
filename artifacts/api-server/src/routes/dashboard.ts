import { Router, type IRouter } from "express";
import { eq, sql, lt, and, inArray } from "drizzle-orm";
import { db, booksTable, membersTable, borrowingsTable } from "@workspace/db";
import { GetDashboardStatsResponse, GetRecentActivityResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [bookStats] = await db
    .select({
      totalBooks: sql<number>`count(*)::int`,
      booksAvailable: sql<number>`sum(${booksTable.availableCopies})::int`,
    })
    .from(booksTable);

  const [memberStats] = await db
    .select({
      totalMembers: sql<number>`count(*)::int`,
      newMembersThisMonth: sql<number>`count(*) filter (where ${membersTable.joinedAt} >= ${startOfMonth})::int`,
    })
    .from(membersTable);

  const [loanStats] = await db
    .select({
      activeLoans: sql<number>`count(*) filter (where ${borrowingsTable.status} = 'borrowed')::int`,
      overdueLoans: sql<number>`count(*) filter (where ${borrowingsTable.status} = 'borrowed' and ${borrowingsTable.dueAt} < ${now})::int`,
    })
    .from(borrowingsTable);

  const stats = {
    totalBooks: bookStats?.totalBooks ?? 0,
    booksAvailable: bookStats?.booksAvailable ?? 0,
    totalMembers: memberStats?.totalMembers ?? 0,
    newMembersThisMonth: memberStats?.newMembersThisMonth ?? 0,
    activeLoans: loanStats?.activeLoans ?? 0,
    overdueLoans: loanStats?.overdueLoans ?? 0,
  };

  res.json(GetDashboardStatsResponse.parse(stats));
});

router.get("/dashboard/activity", async (_req, res): Promise<void> => {
  const borrowings = await db
    .select()
    .from(borrowingsTable)
    .orderBy(sql`${borrowingsTable.borrowedAt} desc`)
    .limit(20);

  const bookIds = [...new Set(borrowings.map((b) => b.bookId))];
  const memberIds = [...new Set(borrowings.map((b) => b.memberId))];

  const books =
    bookIds.length > 0
      ? await db.select().from(booksTable).where(inArray(booksTable.id, bookIds))
      : [];
  const members =
    memberIds.length > 0
      ? await db.select().from(membersTable).where(inArray(membersTable.id, memberIds))
      : [];

  const bookMap = new Map(books.map((b) => [b.id, b]));
  const memberMap = new Map(members.map((m) => [m.id, m]));

  const recentMembers = await db
    .select()
    .from(membersTable)
    .orderBy(sql`${membersTable.joinedAt} desc`)
    .limit(5);

  const recentBooks = await db
    .select()
    .from(booksTable)
    .orderBy(sql`${booksTable.createdAt} desc`)
    .limit(5);

  type ActivityItem = {
    id: number;
    type: "checkout" | "return" | "new_member" | "new_book";
    description: string;
    memberName?: string;
    bookTitle?: string;
    occurredAt: string;
  };

  const activities: ActivityItem[] = [];

  for (const b of borrowings) {
    const book = bookMap.get(b.bookId);
    const member = memberMap.get(b.memberId);
    if (b.status === "returned" && b.returnedAt) {
      activities.push({
        id: b.id * 10 + 1,
        type: "return",
        description: `${member?.name ?? "Member"} returned "${book?.title ?? "a book"}"`,
        memberName: member?.name,
        bookTitle: book?.title,
        occurredAt: b.returnedAt.toISOString(),
      });
    } else {
      activities.push({
        id: b.id * 10,
        type: "checkout",
        description: `${member?.name ?? "Member"} checked out "${book?.title ?? "a book"}"`,
        memberName: member?.name,
        bookTitle: book?.title,
        occurredAt: b.borrowedAt.toISOString(),
      });
    }
  }

  for (const m of recentMembers) {
    activities.push({
      id: m.id * 100 + 200,
      type: "new_member",
      description: `New member registered: ${m.name}`,
      memberName: m.name,
      occurredAt: m.joinedAt.toISOString(),
    });
  }

  for (const b of recentBooks) {
    activities.push({
      id: b.id * 100 + 300,
      type: "new_book",
      description: `New book added: "${b.title}" by ${b.author}`,
      bookTitle: b.title,
      occurredAt: b.createdAt.toISOString(),
    });
  }

  activities.sort(
    (a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime()
  );

  const unique = activities.slice(0, 20);

  res.json(GetRecentActivityResponse.parse(unique));
});

export default router;
