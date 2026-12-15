import Link from "next/link";
import { useUser, useAuth } from "@clerk/nextjs";
import { usePathname } from "next/navigation";

const navItems = [
  { name: "Dashboard", href: "/dashboard" },
  { name: "Students", href: "/students" },
  { name: "Teachers", href: "/teachers" },
  { name: "Attendance", href: "/attendance/mark" },
  { name: "Exams", href: "/exams" },
  { name: "Timetable", href: "/timetable" },
];

export default function Navbar() {
  const { user } = useUser();
  const { signOut } = useAuth();
  const pathname = usePathname();

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-xl font-bold tracking-tight">SKULII</span>
          </Link>
        </div>
        <div className="hidden md:flex items-center gap-6 text-sm font-medium">
          {navItems.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                pathname === item.href
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-accent"
              }`}
            >
              {item.name}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="hidden sm:flex items-center gap-2 whitespace-nowrap rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors">
            Dashboard
          </Link>
          <button
            onClick={() => signOut()}
            className="flex items-center gap-2 rounded-md bg-transparent px-3 py-2 text-sm font-medium text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
      {user && (
        <div className="border-t border-border">
          <div className="flex items-center gap-2 px-4 py-2 text-xs text-muted-foreground">
            <span className="font-medium">{user.fullName || user.emailAddresses[0]?.emailAddress}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
              {(user.publicMetadata?.role as string) || "user"}
            </span>
          </div>
        </div>
      )}
    </nav>
  );
}
