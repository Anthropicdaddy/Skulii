"use client";

import {
  deleteTimetableEntryAction,
  getTimetableAction,
  saveTimetableEntryAction,
} from "@/lib/actions/timetable";
import {
  getAcademicContextAction,
  getSetupClassesAction,
  getSetupSubjectsAction,
} from "@/lib/actions/academics";
import { getTeachersAction } from "@/lib/actions/teachers";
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
import { toast, Toaster } from "@/components/ui/toast";
import { CalendarDays, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type {
  ClassWithStreams,
  TimetableEntryDetails,
} from "@school-erp/db";

const ALL = "__all__";

const DAYS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
];

const PERIOD_TIMES = [
  { start: "08:00", end: "08:45" },
  { start: "08:45", end: "09:30" },
  { start: "09:30", end: "10:15" },
  { start: "10:30", end: "11:15" },
  { start: "11:15", end: "12:00" },
  { start: "12:00", end: "12:45" },
  { start: "13:30", end: "14:15" },
  { start: "14:15", end: "15:00" },
];

interface SubjectOption {
  id: string;
  name: string;
}
interface TeacherOption {
  id: string;
  name: string;
}
interface TermOption {
  id: string;
  name: string;
  is_current: boolean;
}

interface SlotForm {
  dayOfWeek: number;
  period: number;
  subjectId: string;
  teacherId: string;
  room: string;
}

export default function TimetablePage() {
  const [classes, setClasses] = useState<ClassWithStreams[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [terms, setTerms] = useState<TermOption[]>([]);
  const [academicYearId, setAcademicYearId] = useState("");

  const [classId, setClassId] = useState("");
  const [streamId, setStreamId] = useState(ALL);
  const [termId, setTermId] = useState("");

  const [entries, setEntries] = useState<TimetableEntryDetails[]>([]);
  const [loading, setLoading] = useState(true);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState<SlotForm>({
    dayOfWeek: 1,
    period: 1,
    subjectId: "",
    teacherId: "",
    room: "",
  });

  useEffect(() => {
    Promise.all([
      getSetupClassesAction(),
      getSetupSubjectsAction(),
      getTeachersAction({ page: 1, pageSize: 100 }),
      getAcademicContextAction(),
    ])
      .then(([classResult, subjectResult, teacherResult, context]) => {
        setClasses(classResult);
        setSubjects(subjectResult);
        setTeachers(
          (teacherResult.data ?? []).map((t: any) => ({
            id: t.id,
            name:
              `${t.user_first_name ?? ""} ${t.user_last_name ?? ""}`.trim() ||
              t.staff_number,
          })),
        );
        setTerms(
          context.terms.map((t) => ({
            id: t.id,
            name: t.name,
            is_current: t.is_current,
          })),
        );
        if (context.academicYear) setAcademicYearId(context.academicYear.id);
        setTermId(
          context.terms.find((t) => t.is_current)?.id ??
            context.terms[0]?.id ??
            "",
        );
        if (classResult[0]) setClassId(classResult[0].id);
      })
      .catch(() => toast("Error", { description: "Failed to load setup data" }));
  }, []);

  const fetchTimetable = useCallback(async () => {
    if (!classId || !termId) {
      setEntries([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setEntries(
        await getTimetableAction({
          classId,
          termId,
          streamId: streamId === ALL ? undefined : streamId,
        }),
      );
    } catch {
      toast("Error", { description: "Failed to load timetable" });
    } finally {
      setLoading(false);
    }
  }, [classId, streamId, termId]);

  useEffect(() => {
    fetchTimetable();
  }, [fetchTimetable]);

  const selectedClass = classes.find((c) => c.id === classId);
  const selectedStream = selectedClass?.streams.find((s) => s.id === streamId);
  const entryBySlot = new Map(
    entries.map((entry) => [`${entry.day_of_week}-${entry.period}`, entry]),
  );

  const openSlot = (dayOfWeek: number, period: number) => {
    const existing = entryBySlot.get(`${dayOfWeek}-${period}`);
    setEditingId(existing?.id ?? null);
    setForm({
      dayOfWeek,
      period,
      subjectId: existing?.subject_id ?? subjects[0]?.id ?? "",
      teacherId: existing?.teacher_id ?? teachers[0]?.id ?? "",
      room: existing?.room ?? "",
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!academicYearId || !classId || !termId) {
      toast("Error", { description: "No academic year or term configured" });
      return;
    }
    setSaving(true);
    try {
      const time = PERIOD_TIMES[form.period - 1];
      const result = await saveTimetableEntryAction(
        {
          classId,
          streamId: streamId === ALL ? undefined : streamId,
          subjectId: form.subjectId,
          teacherId: form.teacherId,
          academicYearId,
          termId,
          dayOfWeek: form.dayOfWeek,
          period: form.period,
          startTime: time.start,
          endTime: time.end,
          room: form.room,
        },
        editingId ?? undefined,
      );
      if (result.success) {
        toast("Success", {
          description: editingId
            ? "Timetable entry updated"
            : "Timetable entry added",
        });
        setDialogOpen(false);
        await fetchTimetable();
      } else {
        toast("Conflict", { description: result.error });
      }
    } catch {
      toast("Error", { description: "Failed to save timetable entry" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingId) return;
    setDeleting(true);
    try {
      const result = await deleteTimetableEntryAction(editingId);
      if (result.success) {
        toast("Success", { description: "Timetable entry removed" });
        setDialogOpen(false);
        await fetchTimetable();
      } else {
        toast("Error", { description: result.error });
      }
    } catch {
      toast("Error", { description: "Failed to delete timetable entry" });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Toaster />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Timetable</h1>
          <p className="text-muted-foreground">
            Weekly class schedule — click a slot to add or edit a lesson
          </p>
        </div>
        <Badge variant="outline" className="w-fit">
          <CalendarDays className="w-4 h-4 mr-2" />
          {entries.length} lessons this week
        </Badge>
      </div>

      <div className="rounded-md border bg-card p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Class</Label>
            <Select value={classId} onValueChange={setClassId}>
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
          <div className="space-y-2">
            <Label>Stream</Label>
            <Select value={streamId} onValueChange={setStreamId}>
              <SelectTrigger>
                <SelectValue placeholder="All streams" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Streams (class timetable)</SelectItem>
                {(selectedClass?.streams ?? []).map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Term</Label>
            <Select value={termId} onValueChange={setTermId}>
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
        </div>

        <div className="overflow-x-auto rounded-md border">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead>
              <tr className="bg-muted/50">
                <th className="w-32 border-b p-3 text-left font-medium">
                  Period
                </th>
                {DAYS.map((day) => (
                  <th
                    key={day.value}
                    className="border-b border-l p-3 text-left font-medium"
                  >
                    {day.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERIOD_TIMES.map((time, index) => {
                const period = index + 1;
                return (
                  <tr key={period}>
                    <th className="border-b p-3 text-left align-top font-medium">
                      <div>{period}</div>
                      <div className="text-xs font-normal text-muted-foreground">
                        {time.start}–{time.end}
                      </div>
                    </th>
                    {DAYS.map((day) => {
                      const entry = entryBySlot.get(
                        `${day.value}-${period}`,
                      );
                      return (
                        <td
                          key={day.value}
                          className="border-b border-l p-2 align-top"
                        >
                          <button
                            type="button"
                            onClick={() => openSlot(day.value, period)}
                            className={`w-full min-h-[64px] rounded-md border p-2 text-left transition-colors ${
                              entry
                                ? "border-primary/30 bg-primary/5 hover:bg-primary/10"
                                : "border-dashed text-muted-foreground hover:bg-accent"
                            }`}
                          >
                            {entry ? (
                              <>
                                <span className="block font-medium">
                                  {entry.subject_name}
                                </span>
                                <span className="block text-xs text-muted-foreground">
                                  {entry.teacher_name}
                                </span>
                                {entry.room && (
                                  <span className="block text-xs text-muted-foreground">
                                    {entry.room}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="flex items-center justify-center gap-1 text-xs">
                                <Plus className="w-3 h-3" /> Add
                              </span>
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!loading && selectedClass && (
          <p className="text-sm text-muted-foreground">
            Showing {selectedClass.name}
            {selectedStream ? ` — ${selectedStream.name} stream` : " (all streams)"}
            . A teacher cannot be double-booked in the same period.
          </p>
        )}
        {loading && (
          <p className="text-sm text-muted-foreground">Loading timetable...</p>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>
                {editingId ? "Edit Lesson" : "Add Lesson"}
              </DialogTitle>
              <DialogDescription>
                {DAYS.find((d) => d.value === form.dayOfWeek)?.label} · Period{" "}
                {form.period} · {PERIOD_TIMES[form.period - 1].start}–
                {PERIOD_TIMES[form.period - 1].end}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Select
                    value={form.subjectId}
                    onValueChange={(v) =>
                      setForm((f) => ({ ...f, subjectId: v }))
                    }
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
                  <Label>Teacher</Label>
                  <Select
                    value={form.teacherId}
                    onValueChange={(v) =>
                      setForm((f) => ({ ...f, teacherId: v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select teacher" />
                    </SelectTrigger>
                    <SelectContent>
                      {teachers.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Day</Label>
                  <Select
                    value={String(form.dayOfWeek)}
                    onValueChange={(v) =>
                      setForm((f) => ({ ...f, dayOfWeek: Number(v) }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DAYS.map((d) => (
                        <SelectItem key={d.value} value={String(d.value)}>
                          {d.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Period</Label>
                  <Select
                    value={String(form.period)}
                    onValueChange={(v) =>
                      setForm((f) => ({ ...f, period: Number(v) }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PERIOD_TIMES.map((_, index) => (
                        <SelectItem key={index + 1} value={String(index + 1)}>
                          Period {index + 1}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="lesson-room">Room (optional)</Label>
                <Input
                  id="lesson-room"
                  value={form.room}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, room: e.target.value }))
                  }
                  placeholder="e.g. Lab 2"
                />
              </div>
            </div>
            <DialogFooter className="sm:justify-between">
              {editingId ? (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={deleting || saving}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  {deleting ? "Removing..." : "Remove"}
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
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
                    saving || !form.subjectId || !form.teacherId
                  }
                >
                  {saving ? "Saving..." : "Save Lesson"}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
