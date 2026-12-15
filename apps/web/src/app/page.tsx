import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b border-border bg-background/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-xl font-bold tracking-tight">SKULII</span>
          </Link>
          <div className="flex items-center gap-6 text-sm font-medium">
            <Link href="#features" className="text-foreground hover:text-primary transition-colors">
              Features
            </Link>
            <Link href="#pricing" className="text-foreground hover:text-primary transition-colors">
              Pricing
            </Link>
            <Link href="#about" className="text-foreground hover:text-primary transition-colors">
              About
            </Link>
            <Link
              href="/sign-in"
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>
      </nav>

      <section className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h1 className="text-5xl font-bold tracking-tight">
          School Management, Simplified.
        </h1>
        <p className="mt-6 text-xl text-muted-foreground max-w-2xl mx-auto">
          A complete ERP for schools — students, attendance, exams, finance,
          timetables, and more. Built for modern institutions.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/sign-up"
            className="flex items-center justify-center rounded-md bg-primary px-8 py-4 text-lg font-semibold text-primary-foreground shadow-lg hover:bg-primary/90 transition-colors"
          >
            Get Started
          </Link>
          <Link
            href="#features"
            className="flex items-center justify-center rounded-md border border-input bg-background px-8 py-4 text-lg font-semibold text-foreground shadow-sm hover:bg-accent transition-colors"
          >
            View Demo
          </Link>
        </div>
      </section>

      <section id="features" className="max-w-7xl mx-auto px-4 py-20 border-t border-border">
        <h2 className="text-3xl font-bold mb-12 text-center">Key Features</h2>
        <div className="grid gap-8 md:grid-cols-3">
          {[
            {
              title: "Student Management",
              desc: "Centralized student records, enrollment, and profiles.",
            },
            {
              title: "Attendance Tracking",
              desc: "Real-time attendance monitoring with parent notifications.",
            },
            {
              title: "Exams & Results",
              desc: "Create exams, record marks, generate report cards.",
            },
            {
              title: "Timetable Scheduling",
              desc: "Automated timetable generation for classes and teachers.",
            },
            {
              title: "Fees & Finance",
              desc: "Fee management, payment tracking, receipts, reporting.",
            },
            {
              title: "Reports & Analytics",
              desc: "Data-driven insights for informed decision-making.",
            },
          ].map((feature) => (
            <Card key={feature.title}>
              <CardHeader>
                <CardTitle className="text-lg">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{feature.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
