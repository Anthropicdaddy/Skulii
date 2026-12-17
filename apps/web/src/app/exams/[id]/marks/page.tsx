"use client";

import {
  getExamAction,
  getExamResultsAction,
  getStudentsForExamAction,
  saveExamResultsAction,
} from "@/lib/actions/exams";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast, Toaster } from "@/components/ui/toast";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { Exam, ExamStudent, ExamResultRow } from "@school-erp/db";

interface MarkDraft {
  marks: string;
  remarks: string;
}

export default function EnterMarksPage() {
  const params = useParams<{ id: string }>();
  const examId = params.id;

  const [exam, setExam] = useState<Exam | null>(null);
  const [students, setStudents] = useState<ExamStudent[]>([]);
  const [drafts, setDrafts] = useState<Record<string, MarkDraft>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [examResult, studentResult] = await Promise.all([
        getExamAction(examId),
        getExamAction(examId).then((e) =>
          e ? getStudentsForExamAction(e.class_id) : [],
        ),
      ]);

      setExam(examResult);
      setStudents(studentResult);

      const results: ExamResultRow[] = await getExamResultsAction(examId);
      const byStudent = new Map(results.map((r) => [r.student_id, r]));
      const initial: Record<string, MarkDraft> = {};
      for (const student of studentResult) {
        const existing = byStudent.get(student.id);
        initial[student.id] = {
          marks: existing?.marks_obtained ?? "",
          remarks: existing?.remarks ?? "",
        };
      }
      setDrafts(initial);
    } catch {
      toast("Error", { description: "Failed to load exam data" });
    } finally {
      setLoading(false);
    }
  }, [examId]);

  useEffect(() => {
    load();
  }, [load]);

  const updateDraft = (studentId: string, patch: Partial<MarkDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [studentId]: { ...(prev[studentId] ?? { marks: "", remarks: "" }), ...patch },
    }));
  };

  const filledCount = Object.values(drafts).filter((d) => d.marks !== "").length;
  const maxMarks = exam ? Number(exam.max_marks) : 0;
  const totalMarks = Object.values(drafts).reduce(
    (sum, d) => sum + (d.marks !== "" ? Number(d.marks) || 0 : 0),
    0,
  );
  const average =
    filledCount > 0 ? Math.round((totalMarks / filledCount) * 10) / 10 : 0;

  const handleSave = async () => {
    setSaving(true);
    try {
      const entries = Object.entries(drafts)
        .filter(([, d]) => d.marks !== "")
        .map(([studentId, d]) => ({
          studentId,
          marksObtained: d.marks,
          remarks: d.remarks,
        }));

      if (entries.length === 0) {
        toast("Error", { description: "Enter at least one mark" });
        return;
      }

      const result = await saveExamResultsAction(examId, entries);
      if (result.success) {
        toast("Success", {
          description: `Saved ${result.count} student result${result.count === 1 ? "" : "s"}`,
        });
        await load();
      } else {
        toast("Error", { description: result.error ?? "Failed to save" });
      }
    } catch {
      toast("Error", { description: "Failed to save results" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Toaster />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <Link
            href="/exams"
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Exams
          </Link>
          <h1 className="text-2xl font-bold">
            {exam ? `Enter Marks — ${exam.name}` : "Enter Marks"}
          </h1>
          <p className="text-muted-foreground">
            {exam
              ? `Maximum marks: ${exam.max_marks} · ${new Date(exam.exam_date).toLocaleDateString()}`
              : "Loading exam..."}
          </p>
        </div>
        <Button onClick={handleSave} disabled={saving || loading || filledCount === 0}>
          <Save className="w-4 h-4 mr-2" />
          {saving ? "Saving..." : "Save Results"}
        </Button>
      </div>

      {!loading && students.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-md border bg-card p-4">
            <p className="text-sm text-muted-foreground">Students with marks</p>
            <p className="text-2xl font-bold">{filledCount}</p>
          </div>
          <div className="rounded-md border bg-card p-4">
            <p className="text-sm text-muted-foreground">Class average</p>
            <p className="text-2xl font-bold">{average}</p>
          </div>
          <div className="rounded-md border bg-card p-4">
            <p className="text-sm text-muted-foreground">Total students</p>
            <p className="text-2xl font-bold">{students.length}</p>
          </div>
        </div>
      )}

      <div className="rounded-md border bg-card p-6">
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Admission #</TableHead>
                <TableHead>Student</TableHead>
                <TableHead className="w-40">Marks</TableHead>
                <TableHead>Remarks</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((student) => (
                <TableRow key={student.id}>
                  <TableCell className="font-medium">
                    {student.admission_number}
                  </TableCell>
                  <TableCell>{student.full_name ?? "—"}</TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={0}
                      max={maxMarks}
                      step="0.5"
                      value={drafts[student.id]?.marks ?? ""}
                      onChange={(e) =>
                        updateDraft(student.id, { marks: e.target.value })
                      }
                      placeholder={String(maxMarks)}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      value={drafts[student.id]?.remarks ?? ""}
                      onChange={(e) =>
                        updateDraft(student.id, { remarks: e.target.value })
                      }
                      placeholder="Optional"
                    />
                  </TableCell>
                </TableRow>
              ))}
              {!loading && students.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="h-24 text-center text-muted-foreground"
                  >
                    {exam
                      ? "No active students found in this class. Add students to a stream in this class first."
                      : "No exam found."}
                  </TableCell>
                </TableRow>
              )}
              {loading && (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="h-24 text-center text-muted-foreground"
                  >
                    Loading...
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
