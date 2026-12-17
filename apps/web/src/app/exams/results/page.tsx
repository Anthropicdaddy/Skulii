"use client";

import {
  getExamResultsAction,
  getExamsAction,
  getStudentReportAction,
} from "@/lib/actions/exams";
import { getStudentsAction } from "@/lib/actions/students";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast, Toaster } from "@/components/ui/toast";
import { gradeFor, percentage } from "@/lib/grades";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { ExamResultRow, ExamWithDetails, StudentReportRow } from "@school-erp/db";

interface StudentOption {
  id: string;
  admission_number: string;
  guardian_name: string;
}

export default function ExamResultsPage() {
  const [exams, setExams] = useState<ExamWithDetails[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [selectedExamId, setSelectedExamId] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [results, setResults] = useState<ExamResultRow[]>([]);
  const [studentReport, setStudentReport] = useState<StudentReportRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      getExamsAction(),
      getStudentsAction({ page: 1, pageSize: 100, isActive: true }),
    ])
      .then(([examsResult, studentsResult]) => {
        setExams(examsResult);
        setStudents(
          (studentsResult.data ?? []).map((s: any) => ({
            id: s.id,
            admission_number: s.admission_number,
            guardian_name: s.guardian_name,
          })),
        );
      })
      .catch(() => toast("Error", { description: "Failed to load data" }));
  }, []);

  const fetchResults = useCallback(async () => {
    if (!selectedExamId) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      setResults(await getExamResultsAction(selectedExamId));
    } catch {
      toast("Error", { description: "Failed to load results" });
    } finally {
      setLoading(false);
    }
  }, [selectedExamId]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  useEffect(() => {
    if (!selectedStudentId) {
      setStudentReport([]);
      return;
    }
    getStudentReportAction(selectedStudentId)
      .then(setStudentReport)
      .catch(() => toast("Error", { description: "Failed to load student report" }));
  }, [selectedStudentId]);

  const selectedExam = exams.find((e) => e.id === selectedExamId);
  const maxMarks = selectedExam ? Number(selectedExam.max_marks) : 0;
  const numericMarks = results.map((r) => Number(r.marks_obtained));
  const average =
    numericMarks.length > 0
      ? Math.round(
          (numericMarks.reduce((a, b) => a + b, 0) / numericMarks.length) * 10,
        ) / 10
      : 0;
  const highest = numericMarks.length ? Math.max(...numericMarks) : 0;
  const lowest = numericMarks.length ? Math.min(...numericMarks) : 0;

  return (
    <div className="space-y-6">
      <Toaster />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Results</h1>
          <p className="text-muted-foreground">
            View exam results and student report cards
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/exams">Manage Exams</Link>
        </Button>
      </div>

      {/* Exam results */}
      <div className="rounded-md border bg-card p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Exam</label>
            <Select value={selectedExamId} onValueChange={setSelectedExamId}>
              <SelectTrigger>
                <SelectValue placeholder="Select an exam" />
              </SelectTrigger>
              <SelectContent>
                {exams.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.name} — {e.subject_name} ({e.class_name})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {selectedExam && results.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="rounded-md border p-4">
              <p className="text-sm text-muted-foreground">Students</p>
              <p className="text-2xl font-bold">{results.length}</p>
            </div>
            <div className="rounded-md border p-4">
              <p className="text-sm text-muted-foreground">Average</p>
              <p className="text-2xl font-bold">{average}</p>
            </div>
            <div className="rounded-md border p-4">
              <p className="text-sm text-muted-foreground">Highest</p>
              <p className="text-2xl font-bold">{highest}</p>
            </div>
            <div className="rounded-md border p-4">
              <p className="text-sm text-muted-foreground">Lowest</p>
              <p className="text-2xl font-bold">{lowest}</p>
            </div>
          </div>
        )}

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Admission #</TableHead>
                <TableHead>Student</TableHead>
                <TableHead className="text-right">Marks</TableHead>
                <TableHead className="text-right">%</TableHead>
                <TableHead className="text-right">Grade</TableHead>
                <TableHead>Remarks</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.map((result) => {
                const marks = Number(result.marks_obtained);
                const grade = gradeFor(marks, maxMarks);
                return (
                  <TableRow key={result.id}>
                    <TableCell className="font-medium">
                      {result.admission_number}
                    </TableCell>
                    <TableCell>{result.full_name ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      {result.marks_obtained} / {selectedExam?.max_marks}
                    </TableCell>
                    <TableCell className="text-right">
                      {percentage(marks, maxMarks)}%
                    </TableCell>
                    <TableCell className="text-right">
                      {grade && <Badge variant="secondary">{grade.grade}</Badge>}
                    </TableCell>
                    <TableCell>{result.remarks ?? "—"}</TableCell>
                  </TableRow>
                );
              })}
              {!loading && selectedExam && results.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No results recorded for this exam yet.
                  </TableCell>
                </TableRow>
              )}
              {!selectedExam && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-24 text-center text-muted-foreground"
                  >
                    Select an exam to view results.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Student report card */}
      <div className="rounded-md border bg-card p-6 space-y-6">
        <div>
          <h2 className="text-lg font-semibold">Student Report</h2>
          <p className="text-sm text-muted-foreground">
            All recorded results for a student
          </p>
        </div>
        <div className="max-w-sm space-y-2">
          <label className="text-sm font-medium">Student</label>
          <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
            <SelectTrigger>
              <SelectValue placeholder="Select a student" />
            </SelectTrigger>
            <SelectContent>
              {students.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.admission_number} — {s.guardian_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedStudentId && (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Year</TableHead>
                  <TableHead>Term</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Exam</TableHead>
                  <TableHead className="text-right">Marks</TableHead>
                  <TableHead className="text-right">Grade</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {studentReport.map((row) => {
                  const marks = Number(row.marks_obtained);
                  const grade = gradeFor(marks, Number(row.max_marks));
                  return (
                    <TableRow key={row.exam_id}>
                      <TableCell>{row.academic_year_name}</TableCell>
                      <TableCell>{row.term_name}</TableCell>
                      <TableCell>{row.subject_name}</TableCell>
                      <TableCell>{row.exam_name}</TableCell>
                      <TableCell className="text-right">
                        {row.marks_obtained} / {row.max_marks}
                      </TableCell>
                      <TableCell className="text-right">
                        {grade && <Badge variant="secondary">{grade.grade}</Badge>}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {studentReport.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="h-24 text-center text-muted-foreground"
                    >
                      No results recorded for this student.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
