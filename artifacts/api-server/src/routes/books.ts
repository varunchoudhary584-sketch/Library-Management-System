import { Router, type IRouter } from "express";
import { eq, ilike, and, sql, inArray } from "drizzle-orm";
import { db, booksTable, borrowingsTable } from "@workspace/db";
import {
  ListBooksQueryParams,
  ListBooksResponse,
  CreateBookBody,
  GetBookParams,
  GetBookResponse,
  UpdateBookParams,
  UpdateBookBody,
  UpdateBookResponse,
  DeleteBookParams,
  GetPopularBooksResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/books/popular", async (_req, res): Promise<void> => {
  const popularBooks = await db
    .select({
      id: booksTable.id,
      title: booksTable.title,
      author: booksTable.author,
      genre: booksTable.genre,
      coverUrl: booksTable.coverUrl,
      borrowCount: sql<number>`count(${borrowingsTable.id})::int`,
    })
    .from(booksTable)
    .leftJoin(borrowingsTable, eq(booksTable.id, borrowingsTable.bookId))
    .groupBy(booksTable.id)
    .orderBy(sql`count(${borrowingsTable.id}) desc`)
    .limit(10);

  res.json(GetPopularBooksResponse.parse(popularBooks.map((b) => ({ ...b, coverUrl: b.coverUrl ?? undefined }))));
});

router.get("/books", async (req, res): Promise<void> => {
  const query = ListBooksQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { search, genre, available } = query.data;
  const conditions = [];

  if (search) {
    conditions.push(
      sql`(${ilike(booksTable.title, `%${search}%`)} OR ${ilike(booksTable.author, `%${search}%`)} OR ${ilike(booksTable.isbn, `%${search}%`)})`
    );
  }
  if (genre) {
    conditions.push(eq(booksTable.genre, genre));
  }
  if (available === true) {
    conditions.push(sql`${booksTable.availableCopies} > 0`);
  }

  const books = await db
    .select()
    .from(booksTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(booksTable.title);

  res.json(ListBooksResponse.parse(books.map((b) => ({ ...b, coverUrl: b.coverUrl ?? undefined, description: b.description ?? undefined, createdAt: b.createdAt.toISOString() }))));
});

router.post("/books", async (req, res): Promise<void> => {
  const parsed = CreateBookBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { totalCopies, ...rest } = parsed.data;
  const [book] = await db
    .insert(booksTable)
    .values({ ...rest, totalCopies, availableCopies: totalCopies })
    .returning();

  res.status(201).json(GetBookResponse.parse({ ...book, coverUrl: book.coverUrl ?? undefined, description: book.description ?? undefined, createdAt: book.createdAt.toISOString() }));
});

router.get("/books/:id", async (req, res): Promise<void> => {
  const params = GetBookParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [book] = await db
    .select()
    .from(booksTable)
    .where(eq(booksTable.id, params.data.id));

  if (!book) {
    res.status(404).json({ error: "Book not found" });
    return;
  }

  res.json(GetBookResponse.parse({ ...book, coverUrl: book.coverUrl ?? undefined, description: book.description ?? undefined, createdAt: book.createdAt.toISOString() }));
});

router.put("/books/:id", async (req, res): Promise<void> => {
  const params = UpdateBookParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateBookBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await db
    .select()
    .from(booksTable)
    .where(eq(booksTable.id, params.data.id));

  if (!existing[0]) {
    res.status(404).json({ error: "Book not found" });
    return;
  }

  const borrowed = existing[0].totalCopies - existing[0].availableCopies;
  const newAvailable = Math.max(0, (parsed.data.totalCopies ?? existing[0].totalCopies) - borrowed);

  const [book] = await db
    .update(booksTable)
    .set({ ...parsed.data, availableCopies: newAvailable })
    .where(eq(booksTable.id, params.data.id))
    .returning();

  res.json(UpdateBookResponse.parse({ ...book, coverUrl: book.coverUrl ?? undefined, description: book.description ?? undefined, createdAt: book.createdAt.toISOString() }));
});

router.delete("/books/:id", async (req, res): Promise<void> => {
  const params = DeleteBookParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [book] = await db
    .delete(booksTable)
    .where(eq(booksTable.id, params.data.id))
    .returning();

  if (!book) {
    res.status(404).json({ error: "Book not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
