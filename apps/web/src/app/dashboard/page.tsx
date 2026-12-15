import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  LayoutDashboard,
  Users,
  Clock,
  BookOpen,
  CreditCard,
  Calendar,
  AlertCircle,
  TrendingUp,
} from "lucide-react";

interface StatCard {
  title: string;
  value: string | number;
  change: string;
  icon: React.ElementType;
  trend: "up" | "down";
}

const stats: StatCard[] = [
  {
    title: "Total Students",
    value: "1,240",
    change: "+12% from last term",
    icon: Users,
    trend: "up",
  },
  {
    title: "Attendance Rate",
    value: "94%",
    change: "+3% vs last week",
    icon: Clock,
    trend: "up",
  },
  {
    title: "Pending Fees",
    value: "KES 450,000",
    change: "12 invoices overdue",
    icon: CreditCard,
    trend: "down",
  },
  {
    title: "Exams Scheduled",
    value: "24",
    change: "This term",
    icon: BookOpen,
    trend: "up",
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            Overview of school operations
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 rounded-md border border-input bg-primary px-3 py-2 text-xs font-medium text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors">
            <Calendar className="w-3 h-3" />
            Today
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {stat.change}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              Attention Needed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              3 students have unpaid fees for this term.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Performance Trend
            </CardTitle>
          </CardHeader>
          <CardContent className="h-48">
            <div className="h-full w-full flex items-center justify-center text-muted-foreground">
              Chart placeholder — Recharts integration
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Recent Enrollments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              12 new students enrolled this week.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
