import { Link } from "wouter";
import { useGetOverdueBorrowings, useReturnBook, getGetOverdueBorrowingsQueryKey, getGetDashboardStatsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { AlertTriangle, RotateCcw, Mail, Calendar, CheckCircle2, Clock, ArrowRight } from "lucide-react";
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
      },
    });
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 bg-red-100 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Overdue Loans</h1>
        </div>
        <p className="text-sm text-muted-foreground mt-1.5">Books that have passed their due date and require follow-up.</p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="h-52 animate-pulse bg-muted border-0" />
          ))}
        </div>
      ) : overdueLoans?.length === 0 ? (
        <div className="bg-white rounded-xl border shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-20">
            <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mb-5">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
            </div>
            <h3 className="text-lg font-bold">All caught up!</h3>
            <p className="text-muted-foreground text-sm mt-1.5 text-center max-w-xs">
              There are no overdue loans at this time. All borrowers are on schedule.
            </p>
            <Link href="/borrowings">
              <Button variant="outline" size="sm" className="mt-6 gap-2">
                View All Loans <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </CardContent>
        </div>
      ) : (
        <>
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <p className="text-sm text-red-700 font-medium">
              {overdueLoans.length} loan{overdueLoans.length !== 1 ? "s are" : " is"} overdue. Please contact the members and request immediate return.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {overdueLoans.map((loan) => {
              const daysOverdue = differenceInDays(new Date(), new Date(loan.dueAt));
              const urgency = daysOverdue > 14 ? "high" : daysOverdue > 7 ? "medium" : "low";
              const urgencyConfig = {
                high: { bg: "bg-red-600", text: "text-red-600", border: "border-red-200" },
                medium: { bg: "bg-orange-500", text: "text-orange-600", border: "border-orange-200" },
                low: { bg: "bg-amber-500", text: "text-amber-600", border: "border-amber-200" },
              }[urgency];

              return (
                <Card key={loan.id} className={`shadow-sm border ${urgencyConfig.border} hover:shadow-md transition-shadow`}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <Link href={`/books/${loan.bookId}`}>
                          <h3 className="font-semibold text-sm leading-snug hover:text-primary transition-colors cursor-pointer line-clamp-2">
                            {loan.bookTitle}
                          </h3>
                        </Link>
                        <p className="text-xs text-muted-foreground mt-0.5">{loan.bookAuthor}</p>
                      </div>
                      <div className={`${urgencyConfig.bg} text-white px-2.5 py-1.5 rounded-lg text-center shrink-0 shadow-sm`}>
                        <p className="text-lg font-bold leading-none">{daysOverdue}</p>
                        <p className="text-[9px] uppercase tracking-wide mt-0.5">days late</p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-3">
                    <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                      <Link href={`/members/${loan.memberId}`}>
                        <p className="text-sm font-semibold hover:text-primary transition-colors cursor-pointer">{loan.memberName}</p>
                      </Link>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Mail className="w-3 h-3 shrink-0" />
                        <span className="truncate">{loan.memberEmail}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground pt-1.5 border-t mt-1">
                        <Calendar className="w-3 h-3 shrink-0" />
                        <span>Due: {format(new Date(loan.dueAt), "MMMM d, yyyy")}</span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 h-8 text-xs gap-1.5"
                        onClick={() =>
                          window.location.href = `mailto:${loan.memberEmail}?subject=Overdue Library Book: ${loan.bookTitle}&body=Dear ${loan.memberName},%0D%0A%0D%0AThe book "${loan.bookTitle}" was due on ${format(new Date(loan.dueAt), "MMMM d, yyyy")} and is now ${daysOverdue} days overdue.%0D%0A%0D%0APlease return it at your earliest convenience.%0D%0A%0D%0AThank you,%0D%0AAlexandria Library`
                        }
                      >
                        <Mail className="w-3 h-3" /> Send Reminder
                      </Button>
                      <Button
                        size="sm"
                        className="flex-1 h-8 text-xs gap-1.5 bg-red-600 hover:bg-red-700 text-white"
                        onClick={() => handleReturn(loan.id)}
                        disabled={returnBook.isPending}
                      >
                        <RotateCcw className="w-3 h-3" /> Mark Returned
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
