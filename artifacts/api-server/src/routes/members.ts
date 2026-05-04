import { Router, type IRouter } from "express";
import { eq, ilike, and, sql } from "drizzle-orm";
import { db, membersTable, borrowingsTable } from "@workspace/db";
import {
  ListMembersQueryParams,
  ListMembersResponse,
  CreateMemberBody,
  GetMemberParams,
  GetMemberResponse,
  UpdateMemberParams,
  UpdateMemberBody,
  UpdateMemberResponse,
  DeleteMemberParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function generateMembershipNumber(): string {
  const prefix = "LIB";
  const num = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${num}`;
}

router.get("/members", async (req, res): Promise<void> => {
  const query = ListMembersQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { search, status } = query.data;
  const conditions = [];

  if (search) {
    conditions.push(
      sql`(${ilike(membersTable.name, `%${search}%`)} OR ${ilike(membersTable.email, `%${search}%`)})`
    );
  }
  if (status) {
    conditions.push(eq(membersTable.status, status));
  }

  const members = await db
    .select()
    .from(membersTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(membersTable.name);

  const activeBorrowingCounts = await db
    .select({
      memberId: borrowingsTable.memberId,
      count: sql<number>`count(*)::int`,
    })
    .from(borrowingsTable)
    .where(eq(borrowingsTable.status, "borrowed"))
    .groupBy(borrowingsTable.memberId);

  const countMap = new Map(activeBorrowingCounts.map((r) => [r.memberId, r.count]));

  const result = members.map((m) => ({
    ...m,
    phone: m.phone ?? undefined,
    joinedAt: m.joinedAt.toISOString(),
    activeBorrowings: countMap.get(m.id) ?? 0,
  }));

  res.json(ListMembersResponse.parse(result));
});

router.post("/members", async (req, res): Promise<void> => {
  const parsed = CreateMemberBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const membershipNumber = generateMembershipNumber();
  const [member] = await db
    .insert(membersTable)
    .values({ ...parsed.data, membershipNumber })
    .returning();

  res.status(201).json(GetMemberResponse.parse({ ...member, phone: member.phone ?? undefined, joinedAt: member.joinedAt.toISOString(), activeBorrowings: 0 }));
});

router.get("/members/:id", async (req, res): Promise<void> => {
  const params = GetMemberParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.id, params.data.id));

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(borrowingsTable)
    .where(
      and(
        eq(borrowingsTable.memberId, params.data.id),
        eq(borrowingsTable.status, "borrowed")
      )
    );

  res.json(GetMemberResponse.parse({ ...member, phone: member.phone ?? undefined, joinedAt: member.joinedAt.toISOString(), activeBorrowings: countRow?.count ?? 0 }));
});

router.put("/members/:id", async (req, res): Promise<void> => {
  const params = UpdateMemberParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateMemberBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [member] = await db
    .update(membersTable)
    .set(parsed.data)
    .where(eq(membersTable.id, params.data.id))
    .returning();

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(borrowingsTable)
    .where(
      and(
        eq(borrowingsTable.memberId, member.id),
        eq(borrowingsTable.status, "borrowed")
      )
    );

  res.json(UpdateMemberResponse.parse({ ...member, phone: member.phone ?? undefined, joinedAt: member.joinedAt.toISOString(), activeBorrowings: countRow?.count ?? 0 }));
});

router.delete("/members/:id", async (req, res): Promise<void> => {
  const params = DeleteMemberParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [member] = await db
    .delete(membersTable)
    .where(eq(membersTable.id, params.data.id))
    .returning();

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
