"use client";

import { useClerk } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  Clock,
  BookOpen,
  Calendar,
  BarChart3,
  CreditCard,
  Settings,
  LogOut,
  ChevronRight,
} from "lucide-react";

const sidebarItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Students", href: "/students", icon: Users },
  { name: "Teachers", href: "/teachers", icon: Users },
  { name: "Attendance", href: "/attendance/mark", icon: Clock },
  { name: "Attendance Reports", href: "/attendance/reports", icon: Calendar },
  { name: "Exams", href: "/exams", icon: BookOpen },
  { name: "Results", href: "/exams/results", icon: BarChart3 },
  { name: "Timetable", href: "/timetable", icon: Calendar },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  { name: "Finance", href: "/finance", icon: CreditCard },
  { name: "Classes & Streams", href: "/setup/classes", icon: Users },
  { name: "Subjects", href: "/setup/subjects", icon: BookOpen },
  { name: "Academic Year", href: "/setup/year", icon: Calendar },
  { name: "Settings", href: "/settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { signOut } = useClerk();

  return (
    <aside className="fixed inset-y-0 left-0 z-20 w-64 border-r border-border bg-background flex flex-col">
      <div className="flex items-center justify-between px-5 py-4">
        <Link href="/dashboard" className="flex items-center gap-2">
          <span className="font-bold text-lg tracking-tight">SKULII</span>
        </Link>
      </div>
      <nav className="flex-1 px-3 space-y-1">
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                pathname === item.href
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-accent hover:text-accent-foreground"
              }`}
            >
              <Icon className="w-5 h-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-border">
        <button
          type="button"
          onClick={() => void signOut({ redirectUrl: "/" })}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
        >
          <LogOut className="w-5 h-5" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
