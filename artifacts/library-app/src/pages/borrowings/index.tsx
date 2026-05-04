import { useState } from "react";
import { Link } from "wouter";
import { useListBorrowings, useCreateBorrowing, useReturnBook, useListBooks, useListMembers, getListBorrowingsQueryKey, getGetDashboardStatsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, BookOpen, Undo } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { format, addDays } from "date-fns";

const createBorrowingSchema = z.object({
  bookId: z.coerce.number().min(1, "Book is required"),
  memberId: z.coerce.number().min(1, "Member is required"),
  dueAt: z.string().min(1, "Due date is required"),
});

export default function Borrowings() {
  const [status, setStatus] = useState<"all" | "borrowed" | "returned" | "overdue">("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: borrowings, isLoading } = useListBorrowings({ 
    status: status !== "all" ? status : undefined 
  });
  
  // For the dialog dropdowns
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
      dueAt: format(addDays(new Date(), 14), 'yyyy-MM-dd'),
    },
  });

  function onSubmit(values: z.infer<typeof createBorrowingSchema>) {
    createBorrowing.mutate({ data: { 
      bookId: values.bookId, 
      memberId: values.memberId, 
      dueAt: new Date(values.dueAt).toISOString() 
    }}, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBorrowingsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        setIsDialogOpen(false);
        form.reset();
      }
    });
  }

  function handleReturn(id: number) {
    returnBook.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBorrowingsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
      }
    });
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold tracking-tight">Active Loans</h1>
          <p className="text-muted-foreground mt-1">Manage book checkouts and returns.</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="shrink-0 gap-2 font-serif">
              <Plus className="w-4 h-4" /> Checkout Book
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="font-serif">Checkout Book</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="memberId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Member</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value ? String(field.value) : undefined}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select active member" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {members?.map(m => (
                          <SelectItem key={m.id} value={String(m.id)}>{m.name} ({m.membershipNumber})</SelectItem>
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
                        <SelectTrigger><SelectValue placeholder="Select available book" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {books?.map(b => (
                          <SelectItem key={b.id} value={String(b.id)}>{b.title} (Avail: {b.availableCopies})</SelectItem>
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
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <Button type="submit" className="w-full" disabled={createBorrowing.isPending}>
                  {createBorrowing.isPending ? "Processing..." : "Complete Checkout"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-card/50">
        <CardContent className="p-4 flex gap-4 items-center">
          <div className="flex-1"></div>
          <div className="flex gap-4 items-center shrink-0">
            <Select value={status} onValueChange={(val: any) => setStatus(val)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Loans</SelectItem>
                <SelectItem value="borrowed">Active Loans</SelectItem>
                <SelectItem value="overdue">Overdue Loans</SelectItem>
                <SelectItem value="returned">Returned</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-4">
          {[1,2,3,4,5].map(i => (
            <Card key={i} className="h-20 animate-pulse bg-muted" />
          ))}
        </div>
      ) : borrowings?.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-lg border border-dashed">
          <BookOpen className="w-10 h-10 mx-auto text-muted-foreground mb-4 opacity-50" />
          <h3 className="text-lg font-serif font-medium">No loans found</h3>
          <p className="text-muted-foreground text-sm mt-1">Try adjusting your status filter.</p>
        </div>
      ) : (
        <div className="rounded-lg border bg-card overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-secondary/50 text-muted-foreground font-mono text-[10px] uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 font-medium">Book</th>
                  <th className="px-4 py-3 font-medium">Patron</th>
                  <th className="px-4 py-3 font-medium">Borrowed</th>
                  <th className="px-4 py-3 font-medium">Due Date</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {borrowings?.map((b) => (
                  <tr key={b.id} className="hover:bg-muted/50 transition-colors">
                    <td className="px-4 py-4">
                      <Link href={`/books/${b.bookId}`} className="font-medium hover:text-primary transition-colors flex flex-col">
                        <span className="font-serif text-base">{b.bookTitle}</span>
                        <span className="text-xs text-muted-foreground font-normal">{b.bookAuthor}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-4">
                      <Link href={`/members/${b.memberId}`} className="hover:text-primary transition-colors flex flex-col">
                        <span className="font-medium">{b.memberName}</span>
                        <span className="text-xs text-muted-foreground">{b.memberEmail}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-4 text-muted-foreground whitespace-nowrap">
                      {format(new Date(b.borrowedAt), 'MMM d, yyyy')}
                    </td>
                    <td className={`px-4 py-4 whitespace-nowrap ${b.status === 'overdue' ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
                      {format(new Date(b.dueAt), 'MMM d, yyyy')}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[10px] uppercase font-mono tracking-wider font-semibold
                        ${b.status === 'borrowed' ? 'bg-primary/10 text-primary border border-primary/20' : 
                          b.status === 'overdue' ? 'bg-destructive text-destructive-foreground' : 
                          'bg-muted text-muted-foreground'}`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      {b.status !== 'returned' && (
                        <Button 
                          size="sm" 
                          variant={b.status === 'overdue' ? "destructive" : "secondary"}
                          onClick={() => handleReturn(b.id)}
                          disabled={returnBook.isPending}
                          className="h-8 shadow-sm"
                        >
                          <Undo className="w-3 h-3 mr-1.5" /> 
                          Return
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
