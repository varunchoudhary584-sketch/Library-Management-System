import { useGetDashboardStats, useGetRecentActivity, useGetPopularBooks } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Book, Users, Activity, Clock, AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: activity, isLoading: activityLoading } = useGetRecentActivity();
  const { data: popular, isLoading: popularLoading } = useGetPopularBooks();

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-serif font-bold tracking-tight">Overview</h1>
        <p className="text-muted-foreground mt-1">Current state of the library.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Collection" value={stats?.totalBooks} icon={Book} loading={statsLoading} />
        <StatCard title="Active Members" value={stats?.totalMembers} icon={Users} loading={statsLoading} />
        <StatCard title="Current Loans" value={stats?.activeLoans} icon={Activity} loading={statsLoading} />
        <StatCard 
          title="Overdue Loans" 
          value={stats?.overdueLoans} 
          icon={AlertCircle} 
          loading={statsLoading}
          valueClassName={stats?.overdueLoans && stats.overdueLoans > 0 ? "text-destructive" : ""}
        />
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <Card className="col-span-2">
          <CardHeader>
            <CardTitle className="font-serif">Recent Activity</CardTitle>
            <CardDescription>Latest movements in the collection.</CardDescription>
          </CardHeader>
          <CardContent>
            {activityLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : activity?.length ? (
              <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
                {activity.map((item) => (
                  <div key={item.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-background bg-secondary text-secondary-foreground shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-lg border bg-card shadow-sm hover-elevate transition-all">
                      <div className="flex flex-col gap-1">
                        <span className="font-medium text-sm">{item.description}</span>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">{format(new Date(item.occurredAt), 'MMM d, h:mm a')}</span>
                          <span className="text-[10px] uppercase tracking-wider font-mono text-muted-foreground px-2 py-0.5 bg-secondary/50 rounded-sm">
                            {item.type.replace('_', ' ')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-muted-foreground">No recent activity</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-serif">Popular Titles</CardTitle>
            <CardDescription>Most borrowed right now.</CardDescription>
          </CardHeader>
          <CardContent>
            {popularLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full" />)}
              </div>
            ) : popular?.length ? (
              <div className="space-y-4">
                {popular.map((book) => (
                  <div key={book.id} className="flex gap-4 items-center group">
                    <div className="h-16 w-12 bg-secondary rounded-sm overflow-hidden flex-shrink-0 border border-border/50 relative shadow-sm transition-transform group-hover:-translate-y-1">
                      {book.coverUrl ? (
                        <img src={book.coverUrl} alt={book.title} className="object-cover w-full h-full" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center opacity-20">
                          <Book className="w-6 h-6" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold truncate group-hover:text-primary transition-colors">{book.title}</h4>
                      <p className="text-xs text-muted-foreground truncate">{book.author}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] bg-secondary px-1.5 rounded-sm text-secondary-foreground">{book.genre}</span>
                        <span className="text-[10px] text-muted-foreground">{book.borrowCount} borrows</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-muted-foreground">No popular books yet</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, loading, valueClassName }: { title: string, value?: number, icon: any, loading: boolean, valueClassName?: string }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <div className={`text-2xl font-bold font-serif ${valueClassName || ''}`}>{value || 0}</div>
        )}
      </CardContent>
    </Card>
  );
}
