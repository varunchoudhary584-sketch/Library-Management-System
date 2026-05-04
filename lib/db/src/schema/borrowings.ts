import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const borrowingsTable = pgTable("borrowings", {
  id: serial("id").primaryKey(),
  bookId: integer("book_id").notNull(),
  memberId: integer("member_id").notNull(),
  borrowedAt: timestamp("borrowed_at", { withTimezone: true }).notNull().defaultNow(),
  dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
  returnedAt: timestamp("returned_at", { withTimezone: true }),
  status: text("status").notNull().default("borrowed"),
});

export const insertBorrowingSchema = createInsertSchema(borrowingsTable).omit({ id: true, borrowedAt: true, returnedAt: true, status: true });
export type InsertBorrowing = z.infer<typeof insertBorrowingSchema>;
export type Borrowing = typeof borrowingsTable.$inferSelect;
