import { Link } from "wouter";
import { useGetOverdueBorrowings, useReturnBook, getGetOverdueBorrowingsQueryKey, getGetDashboardStatsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AlertCircle, Undo, ArrowRight, Calendar, Mail } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { format, differenceInDays } from "date-fns";

export default function OverdueBorrowings() {
  const { data: overdueLoans, isLoading } = useGetOverdueBorrowings();
  const queryClient = useQueryClient();
  const returnBook = useReturnBook();

  function handleReturn(id: number) {
    returnBook.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetOverdueBorrowingsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
      }
    });
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold tracking-tight text-destructive flex items-center gap-3">
            <AlertCircle className="w-8 h-8" /> Overdue Loans
          </h1>
          <p className="text-muted-foreground mt-1">Requires immediate attention and follow-up.</p>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1,2,3].map(i => (
            <Card key={i} className="h-48 animate-pulse bg-muted border-destructive/20" />
          ))}
        </div>
      ) : overdueLoans?.length === 0 ? (
        <Card className="border-border bg-card/50 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-20">
            <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-4">
              <Calendar className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-serif font-bold">All caught up</h3>
            <p className="text-muted-foreground mt-2">There are currently no overdue loans in the system.</p>
            <Link href="/borrowings">
              <Button variant="outline" className="mt-6 font-serif">View All Loans</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {overdueLoans?.map((loan) => {
            const daysOverdue = differenceInDays(new Date(), new Date(loan.dueAt));
            
            return (
              <Card key={loan.id} className="border-destructive/30 shadow-sm hover-elevate transition-all relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-1 h-full bg-destructive"></div>
                <CardHeader className="pb-3 flex flex-row items-start justify-between space-y-0">
                  <div className="space-y-1">
                    <CardTitle className="font-serif leading-tight text-lg group-hover:text-primary transition-colors">
                      <Link href={`/books/${loan.bookId}`}>{loan.bookTitle}</Link>
                    </CardTitle>
                    <CardDescription className="text-xs">{loan.bookAuthor}</CardDescription>
                  </div>
                  <div className="bg-destructive text-destructive-foreground px-2 py-1 rounded-sm text-[10px] font-bold uppercase tracking-widest font-mono shrink-0 text-center flex flex-col items-center shadow-sm">
                    <span className="text-lg leading-none mb-0.5">{daysOverdue}</span>
                    <span>Days Late</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="bg-secondary/50 rounded-lg p-3 space-y-2 mb-4 border">
                    <div className="flex items-center justify-between text-sm">
                      <Link href={`/members/${loan.memberId}`} className="font-medium hover:underline flex items-center gap-1.5">
                        {loan.memberName}
                      </Link>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Mail className="w-3 h-3" /> {loan.memberEmail}
                    </div>
                    <div className="text-xs text-muted-foreground pt-2 border-t mt-2 flex justify-between">
                      <span>Due: {format(new Date(loan.dueAt), 'MMM d, yyyy')}</span>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 w-full">
                    <Button 
                      variant="outline" 
                      className="flex-1 text-xs"
                      onClick={() => window.location.href = `mailto:${loan.memberEmail}?subject=Overdue Library Book: ${loan.bookTitle}&body=Dear ${loan.memberName},%0D%0A%0D%0APlease note that the book "${loan.bookTitle}" was due on ${format(new Date(loan.dueAt), 'MMM d, yyyy')} and is now ${daysOverdue} days overdue.%0D%0A%0D%0APlease return it as soon as possible.%0D%0A%0D%0AThank you,%0D%0AThe Library`}
                    >
                      <Mail className="w-3 h-3 mr-2" /> Email
                    </Button>
                    <Button 
                      variant="destructive" 
                      className="flex-1 text-xs shadow-sm"
                      onClick={() => handleReturn(loan.id)}
                      disabled={returnBook.isPending}
                    >
                      <Undo className="w-3 h-3 mr-2" /> 
                      Return Book
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
