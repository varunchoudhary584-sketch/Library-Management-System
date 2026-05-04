import { Router, type IRouter } from "express";
import { eq, and, lt, sql, inArray } from "drizzle-orm";
import { db, borrowingsTable, booksTable, membersTable } from "@workspace/db";
import {
  ListBorrowingsQueryParams,
  ListBorrowingsResponse,
  CreateBorrowingBody,
  ReturnBookParams,
  ReturnBookResponse,
  GetOverdueBorrowingsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function enrichBorrowing(b: typeof borrowingsTable.$inferSelect) {
  const [book] = await db.select().from(booksTable).where(eq(booksTable.id, b.bookId));
  const [member] = await db.select().from(membersTable).where(eq(membersTable.id, b.memberId));
  return {
    ...b,
    bookTitle: book?.title ?? "Unknown",
    bookAuthor: book?.author ?? "Unknown",
    memberName: member?.name ?? "Unknown",
    memberEmail: member?.email ?? "",
    borrowedAt: b.borrowedAt.toISOString(),
    dueAt: b.dueAt.toISOString(),
    returnedAt: b.returnedAt?.toISOString() ?? null,
  };
}

async function enrichBorrowings(borrowings: (typeof borrowingsTable.$inferSelect)[]) {
  if (borrowings.length === 0) return [];

  const bookIds = [...new Set(borrowings.map((b) => b.bookId))];
  const memberIds = [...new Set(borrowings.map((b) => b.memberId))];

  const books = bookIds.length > 0
    ? await db.select().from(booksTable).where(inArray(booksTable.id, bookIds))
    : [];

  const members = memberIds.length > 0
    ? await db.select().from(membersTable).where(inArray(membersTable.id, memberIds))
    : [];

  const bookMap = new Map(books.map((b) => [b.id, b]));
  const memberMap = new Map(members.map((m) => [m.id, m]));

  return borrowings.map((b) => ({
    ...b,
    bookTitle: bookMap.get(b.bookId)?.title ?? "Unknown",
    bookAuthor: bookMap.get(b.bookId)?.author ?? "Unknown",
    memberName: memberMap.get(b.memberId)?.name ?? "Unknown",
    memberEmail: memberMap.get(b.memberId)?.email ?? "",
    borrowedAt: b.borrowedAt.toISOString(),
    dueAt: b.dueAt.toISOString(),
    returnedAt: b.returnedAt?.toISOString() ?? null,
  }));
}

router.get("/borrowings/overdue", async (_req, res): Promise<void> => {
  const now = new Date();
  const borrowings = await db
    .select()
    .from(borrowingsTable)
    .where(
      and(
        eq(borrowingsTable.status, "borrowed"),
        lt(borrowingsTable.dueAt, now)
      )
    )
    .orderBy(borrowingsTable.dueAt);

  await db
    .update(borrowingsTable)
    .set({ status: "overdue" })
    .where(
      and(
        eq(borrowingsTable.status, "borrowed"),
        lt(borrowingsTable.dueAt, now)
      )
    );

  const enriched = await enrichBorrowings(borrowings.map((b) => ({ ...b, status: "overdue" })));
  res.json(GetOverdueBorrowingsResponse.parse(enriched));
});

router.get("/borrowings", async (req, res): Promise<void> => {
  const query = ListBorrowingsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { memberId, status } = query.data;
  const conditions = [];

  if (memberId) conditions.push(eq(borrowingsTable.memberId, memberId));
  if (status) conditions.push(eq(borrowingsTable.status, status));

  const borrowings = await db
    .select()
    .from(borrowingsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`${borrowingsTable.borrowedAt} desc`);

  const enriched = await enrichBorrowings(borrowings);
  res.json(ListBorrowingsResponse.parse(enriched));
});

router.post("/borrowings", async (req, res): Promise<void> => {
  const parsed = CreateBorrowingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [book] = await db
    .select()
    .from(booksTable)
    .where(eq(booksTable.id, parsed.data.bookId));

  if (!book) {
    res.status(404).json({ error: "Book not found" });
    return;
  }

  if (book.availableCopies <= 0) {
    res.status(400).json({ error: "No copies available" });
    return;
  }

  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.id, parsed.data.memberId));

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  const [borrowing] = await db
    .insert(borrowingsTable)
    .values({
      bookId: parsed.data.bookId,
      memberId: parsed.data.memberId,
      dueAt: new Date(parsed.data.dueAt),
      status: "borrowed",
    })
    .returning();

  await db
    .update(booksTable)
    .set({ availableCopies: book.availableCopies - 1 })
    .where(eq(booksTable.id, book.id));

  const enriched = await enrichBorrowing(borrowing);
  res.status(201).json(ReturnBookResponse.parse(enriched));
});

router.put("/borrowings/:id/return", async (req, res): Promise<void> => {
  const params = ReturnBookParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [borrowing] = await db
    .select()
    .from(borrowingsTable)
    .where(eq(borrowingsTable.id, params.data.id));

  if (!borrowing) {
    res.status(404).json({ error: "Borrowing not found" });
    return;
  }

  if (borrowing.status === "returned") {
    res.status(400).json({ error: "Book already returned" });
    return;
  }

  const [updated] = await db
    .update(borrowingsTable)
    .set({ status: "returned", returnedAt: new Date() })
    .where(eq(borrowingsTable.id, params.data.id))
    .returning();

  await db
    .update(booksTable)
    .set({ availableCopies: sql`${booksTable.availableCopies} + 1` })
    .where(eq(booksTable.id, borrowing.bookId));

  const enriched = await enrichBorrowing(updated);
  res.json(ReturnBookResponse.parse(enriched));
});

export default router;
