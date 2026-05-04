import { useGetDashboardStats, useGetRecentActivity, useGetPopularBooks } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Book, Users, BookOpen, AlertCircle, TrendingUp, ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { format } from "date-fns";

const statConfig = [
  {
    key: "totalBooks" as const,
    label: "Total Books",
    icon: Book,
    iconBg: "bg-blue-50",
    iconColor: "text-blue-600",
    borderColor: "border-blue-100",
  },
  {
    key: "totalMembers" as const,
    label: "Active Members",
    icon: Users,
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    borderColor: "border-emerald-100",
  },
  {
    key: "activeLoans" as const,
    label: "Current Loans",
    icon: BookOpen,
    iconBg: "bg-violet-50",
    iconColor: "text-violet-600",
    borderColor: "border-violet-100",
  },
  {
    key: "overdueLoans" as const,
    label: "Overdue Loans",
    icon: AlertCircle,
    iconBg: "bg-red-50",
    iconColor: "text-red-600",
    borderColor: "border-red-100",
    isAlert: true,
  },
];

const activityTypeConfig: Record<string, { label: string; color: string }> = {
  book_borrowed: { label: "Borrowed", color: "bg-blue-100 text-blue-700" },
  book_returned: { label: "Returned", color: "bg-emerald-100 text-emerald-700" },
  book_overdue: { label: "Overdue", color: "bg-red-100 text-red-700" },
  new_member: { label: "New Member", color: "bg-violet-100 text-violet-700" },
  new_book: { label: "New Book", color: "bg-amber-100 text-amber-700" },
};

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: activity, isLoading: activityLoading } = useGetRecentActivity();
  const { data: popular, isLoading: popularLoading } = useGetPopularBooks();

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">Welcome back. Here's what's happening in the library.</p>
        </div>
        <div className="text-right hidden sm:block">
          <p className="text-xs text-muted-foreground">Today</p>
          <p className="text-sm font-semibold text-foreground">{format(new Date(), "EEEE, MMMM d")}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statConfig.map((cfg) => {
          const Icon = cfg.icon;
          const val = stats?.[cfg.key];
          return (
            <Card key={cfg.key} className={`shadow-sm border ${cfg.borderColor} hover:shadow-md transition-shadow`}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className={`p-2.5 rounded-lg ${cfg.iconBg}`}>
                    <Icon className={`h-5 w-5 ${cfg.iconColor}`} />
                  </div>
                  <TrendingUp className="h-3.5 w-3.5 text-muted-foreground/40" />
                </div>
                <div className="mt-4">
                  {statsLoading ? (
                    <Skeleton className="h-8 w-16 mb-1" />
                  ) : (
                    <p className={`text-3xl font-bold tracking-tight ${cfg.isAlert && val && val > 0 ? "text-red-600" : "text-foreground"}`}>
                      {val ?? 0}
                    </p>
                  )}
                  <p className="text-sm text-muted-foreground font-medium mt-0.5">{cfg.label}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3 shadow-sm">
          <CardHeader className="pb-3 border-b">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
                <CardDescription className="text-xs mt-0.5">Latest transactions and events</CardDescription>
              </div>
              <Link href="/borrowings">
                <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground">
                  View all <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {activityLoading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex gap-3 items-center">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-3/4" />
                      <Skeleton className="h-3 w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : activity?.length ? (
              <div className="divide-y">
                {activity.slice(0, 8).map((item, idx) => {
                  const typeInfo = activityTypeConfig[item.type] ?? { label: item.type, color: "bg-gray-100 text-gray-700" };
                  return (
                    <div key={`activity-${item.id}-${idx}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/30 transition-colors">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                        <BookOpen className="w-3.5 h-3.5 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-foreground leading-snug truncate">{item.description}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{format(new Date(item.occurredAt), "MMM d, h:mm a")}</p>
                      </div>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${typeInfo.color}`}>
                        {typeInfo.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground text-sm">No recent activity</div>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-2 shadow-sm">
          <CardHeader className="pb-3 border-b">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold">Popular Titles</CardTitle>
                <CardDescription className="text-xs mt-0.5">Most borrowed books</CardDescription>
              </div>
              <Link href="/books">
                <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground">
                  View all <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {popularLoading ? (
              <div className="p-4 space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex gap-3">
                    <Skeleton className="h-16 w-11 rounded-md" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-full" />
                      <Skeleton className="h-3 w-2/3" />
                      <Skeleton className="h-3 w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : popular?.length ? (
              <div className="divide-y">
                {popular.map((book, idx) => (
                  <Link key={book.id} href={`/books/${book.id}`}>
                    <div className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/30 transition-colors cursor-pointer group">
                      <span className="text-xs font-bold text-muted-foreground/40 w-4 shrink-0">{idx + 1}</span>
                      <div className="h-14 w-10 bg-muted rounded-md overflow-hidden flex items-center justify-center shrink-0 border">
                        {book.coverUrl ? (
                          <img src={book.coverUrl} alt={book.title} className="object-cover w-full h-full" />
                        ) : (
                          <Book className="w-4 h-4 text-muted-foreground/30" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate group-hover:text-primary transition-colors">{book.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{book.author}</p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 font-normal">{book.genre}</Badge>
                          <span className="text-[10px] text-muted-foreground">{book.borrowCount} borrows</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground text-sm">No data yet</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
