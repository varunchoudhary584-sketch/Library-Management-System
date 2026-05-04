import { Link, useLocation } from "wouter";
import { Book, Users, LayoutDashboard, Clock, BookOpen, Menu, Library, ChevronRight, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useClerk, useUser } from "@clerk/react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/books", label: "Catalog", icon: Book },
  { href: "/members", label: "Members", icon: Users },
  { href: "/borrowings", label: "Loans", icon: BookOpen },
  { href: "/borrowings/overdue", label: "Overdue", icon: Clock },
];

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  const [location] = useLocation();

  return (
    <nav className="space-y-0.5 px-3">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = item.exact
          ? location === item.href
          : location === item.href || (item.href !== "/" && location.startsWith(item.href));
        return (
          <Link key={item.href} href={item.href} onClick={onNavigate}>
            <div
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer transition-all duration-150 group relative
                ${isActive
                  ? "bg-white/12 text-white"
                  : "text-white/55 hover:text-white/90 hover:bg-white/8"
                }`}
            >
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-blue-400 rounded-full" />
              )}
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-blue-400" : "text-white/40 group-hover:text-white/70"}`} />
              <span>{item.label}</span>
              {isActive && <ChevronRight className="ml-auto h-3.5 w-3.5 text-white/30" />}
            </div>
          </Link>
        );
      })}
    </nav>
  );
}

function UserFooter() {
  const { signOut } = useClerk();
  const { user } = useUser();
  const name = user?.fullName || user?.primaryEmailAddress?.emailAddress || "User";
  const initials = name.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="flex items-center gap-2.5 px-2">
      <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center shrink-0 text-white text-xs font-bold">
        {initials}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-white/80 truncate">{name}</p>
        <p className="text-[10px] text-white/35 truncate">{user?.primaryEmailAddress?.emailAddress ?? ""}</p>
      </div>
      <button
        onClick={() => signOut({ redirectUrl: "/" })}
        className="text-white/30 hover:text-white/70 transition-colors p-1 rounded"
        title="Sign out"
      >
        <LogOut className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

function SidebarLogo() {
  return (
    <div className="px-6 py-5 border-b border-white/8">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center shadow-lg">
          <Library className="h-4.5 w-4.5 text-white" />
        </div>
        <div>
          <h1 className="font-serif font-bold text-white text-base leading-tight tracking-tight">Alexandria</h1>
          <p className="text-[10px] text-white/35 uppercase tracking-widest font-medium mt-0.5">Library System</p>
        </div>
      </div>
    </div>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop Sidebar */}
      <aside
        className="hidden md:flex flex-col w-60 shrink-0 fixed inset-y-0 left-0 z-30"
        style={{ background: "hsl(222, 35%, 13%)" }}
      >
        <SidebarLogo />
        <div className="flex-1 overflow-y-auto py-4">
          <p className="px-6 text-[10px] font-semibold uppercase tracking-widest text-white/25 mb-2">Navigation</p>
          <NavItems />
        </div>
        <div className="px-4 py-4 border-t border-white/8">
          <UserFooter />
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 border-b bg-background/95 backdrop-blur flex items-center px-4 z-50 shadow-sm">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="mr-3 h-8 w-8">
              <Menu className="h-4 w-4" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-60 p-0 border-0" style={{ background: "hsl(222, 35%, 13%)" }}>
            <SidebarLogo />
            <div className="py-4">
              <p className="px-6 text-[10px] font-semibold uppercase tracking-widest text-white/25 mb-2">Navigation</p>
              <NavItems />
            </div>
          </SheetContent>
        </Sheet>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-blue-500 rounded-md flex items-center justify-center">
            <Library className="h-3.5 w-3.5 text-white" />
          </div>
          <span className="font-serif font-bold text-base">Alexandria</span>
        </div>
      </div>

      <main className="flex-1 md:pl-60 pt-14 md:pt-0 min-h-screen">
        <div className="max-w-6xl mx-auto p-6 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
