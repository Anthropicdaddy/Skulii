"use client";

import { getExamsAction } from "@/lib/actions/exams";
import { getFinanceSummaryAction } from "@/lib/actions/finance";
import { getStudentsAction } from "@/lib/actions/students";
import { getTeachersAction } from "@/lib/actions/teachers";
import { Badge } from "@/components/ui/badge";
import { toast, Toaster } from "@/components/ui/toast";
import { formatCurrency, formatDate } from "@/lib/format";
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  CreditCard,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ExamWithDetails } from "@school-erp/db";

export default function ReportsPage() {
  const [totals, setTotals] = useState({
    students: 0,
    teachers: 0,
    exams: 0,
    outstanding: 0,
  });
  const [recentExams, setRecentExams] = useState<ExamWithDetails[]>([]);

  useEffect(() => {
    Promise.all([
      getStudentsAction({ page: 1, pageSize: 1, isActive: true }),
      getTeachersAction({ page: 1, pageSize: 1 }),
      getExamsAction(),
      getFinanceSummaryAction(),
    ])
      .then(([students, teachers, exams, finance]) => {
        setTotals({
          students: students.total ?? 0,
          teachers: teachers.total ?? 0,
          exams: exams.length,
          outstanding: finance.outstanding,
        });
        setRecentExams(exams.slice(0, 5));
      })
      .catch(() => toast("Error", { description: "Failed to load reports" }));
  }, []);

  const cards = [
    {
      title: "Students",
      description: "Enrolled student records and admission details",
      href: "/students",
      icon: Users,
      value: String(totals.students),
    },
    {
      title: "Attendance",
      description: "Daily registers, absences and class summaries",
      href: "/attendance/reports",
      icon: CalendarCheck,
      value: "View",
    },
    {
      title: "Exams & Results",
      description: "Marks analysis and student report cards",
      href: "/exams/results",
      icon: BookOpen,
      value: String(totals.exams),
    },
    {
      title: "Finance",
      description: "Invoices, payments and outstanding balances",
      href: "/finance",
      icon: CreditCard,
      value: formatCurrency(totals.outstanding),
    },
  ];

  return (
    <div className="space-y-6">
      <Toaster />

      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-muted-foreground">
          Quick access to attendance, academic and financial reports
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((card) => (
          <Link
            key={card.title}
            href={card.href}
            className="rounded-md border bg-card p-6 transition-colors hover:bg-accent/40"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <card.icon className="w-5 h-5 text-muted-foreground" />
                <h2 className="font-semibold">{card.title}</h2>
              </div>
              <Badge variant="secondary">{card.value}</Badge>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {card.description}
            </p>
          </Link>
        ))}
      </div>

      <div className="rounded-md border bg-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Recent exams</h2>
        </div>
        {recentExams.length > 0 ? (
          <div className="divide-y">
            {recentExams.map((exam) => (
              <Link
                key={exam.id}
                href={`/exams/${exam.id}/marks`}
                className="flex items-center justify-between gap-4 py-3 text-sm hover:underline"
              >
                <span className="font-medium">{exam.name}</span>
                <span className="text-muted-foreground">
                  {exam.subject_name} · {exam.class_name} ·{" "}
                  {formatDate(exam.exam_date)}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No exams recorded yet.
          </p>
        )}
      </div>
    </div>
  );
}
