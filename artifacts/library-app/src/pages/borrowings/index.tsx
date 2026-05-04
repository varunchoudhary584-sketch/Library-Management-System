import { useState } from "react";
import { Link } from "wouter";
import {
  useListBorrowings, useCreateBorrowing, useReturnBook,
  useListBooks, useListMembers,
  getListBorrowingsQueryKey, getGetDashboardStatsQueryKey
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, BookOpen, RotateCcw, AlertCircle, Clock } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { format, addDays, isPast, parseISO } from "date-fns";

const createBorrowingSchema = z.object({
  bookId: z.coerce.number().min(1, "Book is required"),
  memberId: z.coerce.number().min(1, "Member is required"),
  dueAt: z.string().min(1, "Due date is required"),
});

const statusConfig: Record<string, { label: string; className: string; icon?: any }> = {
  borrowed: { label: "Active", className: "bg-blue-50 text-blue-700 border border-blue-200" },
  overdue: { label: "Overdue", className: "bg-red-50 text-red-700 border border-red-200", icon: AlertCircle },
  returned: { label: "Returned", className: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
};

export default function Borrowings() {
  const [status, setStatus] = useState<"all" | "borrowed" | "returned" | "overdue">("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: borrowings, isLoading } = useListBorrowings({
    status: status !== "all" ? status : undefined,
  });
  const { data: books } = useListBooks({ available: true });
  const { data: members } = useListMembers({ status: "active" });

  const queryClient = useQueryClient();
  const createBorrowing = useCreateBorrowing();
  const returnBook = useReturnBook();

  const form = useForm<z.infer<typeof createBorrowingSchema>>({
    resolver: zodResolver(createBorrowingSchema),
    defaultValues: {
      bookId: 0,
      memberId: 0,
      dueAt: format(addDays(new Date(), 14), "yyyy-MM-dd"),
    },
  });

  function onSubmit(values: z.infer<typeof createBorrowingSchema>) {
    createBorrowing.mutate(
      { data: { bookId: values.bookId, memberId: values.memberId, dueAt: new Date(values.dueAt).toISOString() } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListBorrowingsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
          setIsDialogOpen(false);
          form.reset();
        },
      }
    );
  }

  function handleReturn(id: number) {
    returnBook.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBorrowingsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
      },
    });
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Loans</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isLoading ? "Loading..." : `${borrowings?.length ?? 0} loan record${borrowings?.length !== 1 ? "s" : ""}`}
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2 shrink-0">
              <Plus className="w-4 h-4" /> New Checkout
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Checkout Book</DialogTitle>
              <DialogDescription>Assign a book to a member for borrowing.</DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
                <FormField control={form.control} name="memberId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Member</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value ? String(field.value) : undefined}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select a member" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {members?.map((m) => (
                          <SelectItem key={m.id} value={String(m.id)}>
                            {m.name} <span className="text-muted-foreground">· {m.membershipNumber}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="bookId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Book</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value ? String(field.value) : undefined}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select an available book" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {books?.map((b) => (
                          <SelectItem key={b.id} value={String(b.id)}>
                            {b.title} <span className="text-muted-foreground">· {b.availableCopies} avail</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="dueAt" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Due Date</FormLabel>
                    <FormControl>
                      <input
                        type="date"
                        className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <Button type="submit" className="w-full" disabled={createBorrowing.isPending}>
                  {createBorrowing.isPending ? "Processing..." : "Confirm Checkout"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-2">
        <Select value={status} onValueChange={(val: any) => setStatus(val)}>
          <SelectTrigger className="w-[160px] bg-white shadow-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Loans</SelectItem>
            <SelectItem value="borrowed">Active</SelectItem>
            <SelectItem value="overdue">Overdue</SelectItem>
            <SelectItem value="returned">Returned</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="h-16 animate-pulse bg-muted border-0" />
          ))}
        </div>
      ) : borrowings?.length === 0 ? (
        <div className="text-center py-24 bg-white rounded-xl border border-dashed">
          <BookOpen className="w-10 h-10 mx-auto text-muted-foreground/30 mb-4" />
          <h3 className="text-base font-semibold">No loans found</h3>
          <p className="text-muted-foreground text-sm mt-1">Try changing the status filter above.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Book</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Member</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">Borrowed</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Due Date</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {borrowings?.map((b) => {
                  const cfg = statusConfig[b.status] ?? statusConfig.borrowed;
                  const StatusIcon = cfg.icon;
                  return (
                    <tr key={b.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-4">
                        <Link href={`/books/${b.bookId}`}>
                          <div className="cursor-pointer hover:text-primary transition-colors">
                            <p className="font-semibold text-sm leading-snug">{b.bookTitle}</p>
                            <p className="text-xs text-muted-foreground">{b.bookAuthor}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-5 py-4">
                        <Link href={`/members/${b.memberId}`}>
                          <div className="cursor-pointer hover:text-primary transition-colors">
                            <p className="font-medium text-sm">{b.memberName}</p>
                            <p className="text-xs text-muted-foreground">{b.memberEmail}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-5 py-4 hidden md:table-cell">
                        <span className="text-sm text-muted-foreground">{format(new Date(b.borrowedAt), "MMM d, yyyy")}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5">
                          {b.status === "overdue" && <Clock className="w-3.5 h-3.5 text-red-500" />}
                          <span className={`text-sm font-medium ${b.status === "overdue" ? "text-red-600" : "text-foreground"}`}>
                            {format(new Date(b.dueAt), "MMM d, yyyy")}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full ${cfg.className}`}>
                          {StatusIcon && <StatusIcon className="w-3 h-3" />}
                          {cfg.label}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        {b.status !== "returned" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleReturn(b.id)}
                            disabled={returnBook.isPending}
                            className={`h-7 text-xs gap-1.5 ${b.status === "overdue" ? "border-red-200 text-red-600 hover:bg-red-50" : ""}`}
                          >
                            <RotateCcw className="w-3 h-3" /> Return
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
