import { Link, useLocation } from "wouter";
import { Book, Users, LayoutDashboard, Clock, Activity, Menu, Library } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

function NavItems() {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/books", label: "Catalog", icon: Book },
    { href: "/members", label: "Members", icon: Users },
    { href: "/borrowings", label: "Loans", icon: Activity },
    { href: "/borrowings/overdue", label: "Overdue", icon: Clock },
  ];

  return (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
        return (
          <Link key={item.href} href={item.href}>
            <Button
              variant={isActive ? "secondary" : "ghost"}
              className={`w-full justify-start gap-3 h-10 ${isActive ? 'bg-secondary/50 font-semibold' : 'text-muted-foreground hover:bg-secondary/20'}`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Button>
          </Link>
        );
      })}
    </nav>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full bg-background selection:bg-primary/20">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r bg-card/50 px-4 py-6">
        <div className="flex items-center gap-3 px-2 mb-10">
          <div className="bg-primary p-2 rounded-md">
            <Library className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-serif font-bold text-lg leading-tight">Alexandria</h1>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">Library System</p>
          </div>
        </div>
        <NavItems />
      </aside>

      {/* Mobile Nav */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 border-b bg-background flex items-center px-4 z-50">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="mr-2">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 pt-10">
            <div className="flex items-center gap-3 px-2 mb-10">
              <div className="bg-primary p-2 rounded-md">
                <Library className="h-5 w-5 text-primary-foreground" />
              </div>
              <h1 className="font-serif font-bold text-lg">Alexandria</h1>
            </div>
            <NavItems />
          </SheetContent>
        </Sheet>
        <span className="font-serif font-bold text-lg">Alexandria</span>
      </div>

      <main className="flex-1 flex flex-col md:pt-0 pt-16">
        <div className="flex-1 max-w-7xl mx-auto w-full p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
