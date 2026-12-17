"use client";

import {
  createExamAction,
  deleteExamAction,
  getExamsAction,
} from "@/lib/actions/exams";
import {
  getAcademicContextAction,
  getSetupClassesAction,
  getSetupSubjectsAction,
} from "@/lib/actions/academics";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { ClipboardList, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { ExamWithDetails } from "@school-erp/db";

const ALL = "__all__";

interface ClassOption {
  id: string;
  name: string;
  level: number;
}
interface SubjectOption {
  id: string;
  code: string;
  name: string;
}

export default function ExamsPage() {
  const [exams, setExams] = useState<ExamWithDetails[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [terms, setTerms] = useState<
    { id: string; name: string; is_current: boolean }[]
  >([]);
  const [academicYearId, setAcademicYearId] = useState("");
  const [loading, setLoading] = useState(true);

  const [classFilter, setClassFilter] = useState(ALL);
  const [termFilter, setTermFilter] = useState(ALL);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    subjectId: "",
    classId: "",
    termId: "",
    maxMarks: "100",
    examDate: new Date().toISOString().split("T")[0],
  });

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ExamWithDetails | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

  const fetchExams = useCallback(async () => {
    try {
      const result = await getExamsAction({
        classId: classFilter === ALL ? undefined : classFilter,
        termId: termFilter === ALL ? undefined : termFilter,
      });
      setExams(result);
    } catch {
      toast("Error", { description: "Failed to load exams" });
    } finally {
      setLoading(false);
    }
  }, [classFilter, termFilter]);

  useEffect(() => {
    fetchExams();
  }, [fetchExams]);

  useEffect(() => {
    Promise.all([
      getSetupClassesAction(),
      getSetupSubjectsAction(),
      getAcademicContextAction(),
    ])
      .then(([classesResult, subjectsResult, context]) => {
        setClasses(classesResult);
        setSubjects(subjectsResult);
        setTerms(
          context.terms.map((t) => ({
            id: t.id,
            name: t.name,
            is_current: t.is_current,
          })),
        );
        if (context.academicYear) setAcademicYearId(context.academicYear.id);
        const currentTerm = context.terms.find((t) => t.is_current);
        if (currentTerm) {
          setForm((f) => ({ ...f, termId: currentTerm.id }));
        }
      })
      .catch(() => toast("Error", { description: "Failed to load setup data" }));
  }, []);

  const openCreateDialog = () => {
    setForm({
      name: "",
      subjectId: subjects[0]?.id ?? "",
      classId: classes[0]?.id ?? "",
      termId: terms.find((t) => t.is_current)?.id ?? terms[0]?.id ?? "",
      maxMarks: "100",
      examDate: new Date().toISOString().split("T")[0],
    });
    setDialogOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!academicYearId) {
      toast("Error", { description: "No academic year configured" });
      return;
    }
    setSaving(true);
    try {
      const result = await createExamAction({ ...form, academicYearId });
      if (result.success) {
        toast("Success", { description: "Exam created" });
        setDialogOpen(false);
        await fetchExams();
      } else {
        toast("Error", { description: result.error });
      }
    } catch {
      toast("Error", { description: "Failed to create exam" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await deleteExamAction(deleteTarget.id);
      if (result.success) {
        toast("Success", { description: "Exam deleted" });
        await fetchExams();
      } else {
        toast("Error", { description: result.error });
      }
    } catch {
      toast("Error", { description: "Failed to delete exam" });
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <Toaster />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Exams</h1>
          <p className="text-muted-foreground">
            Create exams and record student marks
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline">
            <Link href="/exams/results">View Results</Link>
          </Button>
          <Button onClick={openCreateDialog}>
            <Plus className="w-4 h-4 mr-2" />
            New Exam
          </Button>
        </div>
      </div>

      <div className="rounded-md border bg-card p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All classes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All Classes</SelectItem>
              {classes.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={termFilter} onValueChange={setTermFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All terms" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All Terms</SelectItem>
              {terms.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Exam</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Term</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Marks</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {exams.map((exam) => (
                <TableRow key={exam.id}>
                  <TableCell className="font-medium">{exam.name}</TableCell>
                  <TableCell>{exam.subject_name}</TableCell>
                  <TableCell>{exam.class_name}</TableCell>
                  <TableCell>{exam.term_name}</TableCell>
                  <TableCell>
                    {new Date(exam.exam_date).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">{exam.max_marks}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/exams/${exam.id}/marks`}>
                          <ClipboardList className="w-4 h-4 mr-1" />
                          Marks
                          {exam.result_count > 0 && (
                            <Badge variant="secondary" className="ml-1">
                              {exam.result_count}
                            </Badge>
                          )}
                        </Link>
                      </Button>
                      <button
                        onClick={() => {
                          setDeleteTarget(exam);
                          setDeleteOpen(true);
                        }}
                        className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                        title="Delete exam"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && exams.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No exams yet. Create an exam to start recording marks.
                  </TableCell>
                </TableRow>
              )}
              {loading && (
                <TableRow>
                  <TableCell
                    colSpan={7}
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

      {/* New exam dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>New Exam</DialogTitle>
              <DialogDescription>
                Create an exam for a subject and class
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="exam-name">Exam Name</Label>
                <Input
                  id="exam-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Mid Term"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Select
                    value={form.subjectId}
                    onValueChange={(v) => setForm({ ...form, subjectId: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Class</Label>
                  <Select
                    value={form.classId}
                    onValueChange={(v) => setForm({ ...form, classId: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select class" />
                    </SelectTrigger>
                    <SelectContent>
                      {classes.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Term</Label>
                  <Select
                    value={form.termId}
                    onValueChange={(v) => setForm({ ...form, termId: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select term" />
                    </SelectTrigger>
                    <SelectContent>
                      {terms.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="exam-max">Max Marks</Label>
                  <Input
                    id="exam-max"
                    type="number"
                    min={1}
                    value={form.maxMarks}
                    onChange={(e) =>
                      setForm({ ...form, maxMarks: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="exam-date">Exam Date</Label>
                  <Input
                    id="exam-date"
                    type="date"
                    value={form.examDate}
                    onChange={(e) =>
                      setForm({ ...form, examDate: e.target.value })
                    }
                    required
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  saving ||
                  !form.name ||
                  !form.subjectId ||
                  !form.classId ||
                  !form.termId
                }
              >
                {saving ? "Saving..." : "Create Exam"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete exam dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Exam</DialogTitle>
            <DialogDescription>
              Delete &quot;{deleteTarget?.name}&quot; and all its results?
              This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
