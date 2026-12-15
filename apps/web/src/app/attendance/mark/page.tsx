"use client";

import { getClassesForAttendanceAction } from "@/lib/actions/attendance";
import { getStreamsForClassAction } from "@/lib/actions/attendance";
import { getStudentsForClassAction } from "@/lib/actions/attendance";
import { markAttendanceAction } from "@/lib/actions/attendance";
import { getExistingAttendanceAction } from "@/lib/actions/attendance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast, Toaster } from "@/components/ui/toast";
import { Calendar, Clock, Plus, ArrowLeft } from "lucide-react";
import { useState, useCallback, useEffect } from "react";

type AttendanceStatus = "present" | "absent" | "late" | "excused";

const STATUS_CONFIG: Record<AttendanceStatus, { label: string; color: string }> = {
  present: { label: "Present", color: "bg-emerald-500/10 text-emerald-700 border-emerald-200" },
  absent: { label: "Absent", color: "bg-rose-500/10 text-rose-700 border-rose-200" },
  late: { label: "Late", color: "bg-amber-500/10 text-amber-700 border-amber-200" },
  excused: { label: "Excused", color: "bg-blue-500/10 text-blue-700 border-blue-200" },
};

export default function MarkAttendancePage() {
  const [classes, setClasses] = useState<Array<{ id: string; name: string }>>([]);
  const [streams, setStreams] = useState<Array<{ id: string; name: string; class_id: string }>>([]);
  const [students, setStudents] = useState<Array<any>>([]);
  const [existingAttendance, setExistingAttendance] = useState<Record<string, string>>({});
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedStreamId, setSelectedStreamId] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [attendanceStatuses, setAttendanceStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadClasses = useCallback(async () => {
    try {
      const result = await getClassesForAttendanceAction();
      setClasses(result || []);
    } catch (error) {
      toast("Error", { description: "Failed to load classes" });
    }
  }, []);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  const handleClassChange = async (classId: string) => {
    setSelectedClassId(classId);
    setSelectedStreamId("");
    setStudents([]);
    setExistingAttendance({});
    setAttendanceStatuses({});

    try {
      const result = await getStreamsForClassAction(classId);
      setStreams(result || []);
    } catch (error) {
      toast("Error", { description: "Failed to load streams" });
    }
  };

  const handleStreamChange = async (streamId: string) => {
    setSelectedStreamId(streamId);
    setStudents([]);
    setExistingAttendance({});
    setAttendanceStatuses({});

    if (!streamId) return;

    try {
      const [studentsResult, existingResult] = await Promise.all([
        getStudentsForClassAction({ classId: selectedClassId, streamId }),
        getExistingAttendanceAction({ classId: selectedClassId, date: selectedDate }),
      ]);

      setStudents(studentsResult || []);

      const existingMap: Record<string, string> = {};
      (existingResult || []).forEach((a: any) => {
        existingMap[a.student_id] = a.status;
      });
      setExistingAttendance(existingMap);

      // Initialize statuses from existing attendance or default to present
      const initialStatuses: Record<string, AttendanceStatus> = {};
      studentsResult.forEach((s: any) => {
        initialStatuses[s.id] = (existingMap[s.id] as AttendanceStatus) || "present";
      });
      setAttendanceStatuses(initialStatuses);
    } catch (error) {
      toast("Error", { description: "Failed to load students" });
    }
  };

  const handleDateChange = async (date: string) => {
    setSelectedDate(date);
    if (!selectedStreamId) return;

    try {
      const existingResult = await getExistingAttendanceAction({
        classId: selectedClassId,
        date,
      });

      const existingMap: Record<string, string> = {};
      (existingResult || []).forEach((a: any) => {
        existingMap[a.student_id] = a.status;
      });
      setExistingAttendance(existingMap);

      // Update statuses for students that have existing records
      const newStatuses = { ...attendanceStatuses };
      students.forEach((s: any) => {
        if (existingMap[s.id]) {
          newStatuses[s.id] = existingMap[s.id] as AttendanceStatus;
        }
      });
      setAttendanceStatuses(newStatuses);
    } catch (error) {
      toast("Error", { description: "Failed to load attendance records" });
    }
  };

  const handleSubmit = async () => {
    if (!selectedClassId || !selectedStreamId) {
      toast("Error", { description: "Please select a class and stream" });
      return;
    }

    setSaving(true);
    try {
      const records = students.map((s) => ({
        student_id: s.id,
        status: attendanceStatuses[s.id] || "present",
        notes: undefined,
      }));

      const result = await markAttendanceAction({
        class_id: selectedClassId,
        date: selectedDate,
        records,
      });

      if (result.success) {
        toast("Success", { description: "Attendance saved successfully" });
      } else {
        toast("Error", { description: result.error || "Failed to save attendance" });
      }
    } catch (error) {
      toast("Error", { description: "Failed to save attendance" });
    } finally {
      setSaving(false);
    }
  };

  const setAllStatus = (status: AttendanceStatus) => {
    const newStatuses: Record<string, AttendanceStatus> = {};
    students.forEach((s) => {
      newStatuses[s.id] = status;
    });
    setAttendanceStatuses(newStatuses);
  };

  return (
    <div className="space-y-6">
      <Toaster />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => window.history.back()}>
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </div>
        <div>
          <h1 className="text-2xl font-bold">Mark Attendance</h1>
          <p className="text-muted-foreground">
            Record daily class attendance
          </p>
        </div>
      </div>

      <div className="rounded-md border bg-card p-6">
        <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
          {/* Selection controls */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="class-select">Class</Label>
              <Select
                onValueChange={handleClassChange}
                defaultValue={selectedClassId || undefined}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select class" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Classes</SelectItem>
                  {classes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="stream-select">Stream</Label>
              <Select
                onValueChange={handleStreamChange}
                defaultValue={selectedStreamId || undefined}
                disabled={!selectedClassId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select stream" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Streams</SelectItem>
                  {streams.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="date-select">Date</Label>
              <Input
                id="date-select"
                type="date"
                value={selectedDate}
                onChange={(e) => handleDateChange(e.target.value)}
              />
            </div>

            <div className="flex items-end">
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={saving || !selectedStreamId || students.length === 0}
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-70"
              >
                {saving ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Saving...
                  </span>
                ) : (
                  <>
                    <Calendar className="w-4 h-4 mr-2" />
                    Save Attendance
                  </>
                )}
              </Button>
            </div>
          </div>

          <Separator />

          {/* Students attendance grid */}
          {students.length > 0 ? (
            <>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Students</h2>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setAllStatus("present")}>
                    All Present
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => setAllStatus("absent")}>
                    All Absent
                  </Button>
                </div>
              </div>

              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-20">Admission #</TableHead>
                      <TableHead>Student Name</TableHead>
                      <TableHead className="w-48">Guardian</TableHead>
                      <TableHead className="w-32 text-center">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="font-medium">
                          {s.admission_number}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{s.admission_number}</div>
                          <div className="text-sm text-muted-foreground">{s.guardian_name || "—"}</div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">{s.guardian_name || "—"}</div>
                          <div className="text-xs text-muted-foreground">{s.guardian_phone || "—"}</div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center gap-2">
                            {["present", "absent", "late", "excused"].map((status) => (
                              <button
                                key={status}
                                onClick={() => {
                                  const newStatuses = { ...attendanceStatuses };
                                  newStatuses[s.id] = status as AttendanceStatus;
                                  setAttendanceStatuses(newStatuses);
                                }}
                                className={`px-2 py-1 rounded text-xs font-medium transition-all ${
                                  attendanceStatuses[s.id] === status
                                    ? "bg-primary text-white shadow-sm"
                                    : "bg-input text-foreground hover:bg-accent"
                                }`}
                              >
                                {STATUS_CONFIG[status as AttendanceStatus].label}
                              </button>
                            ))}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  {students.length} students
                </div>
                <div className="text-sm text-muted-foreground">
                  {selectedStreamId ? streams.find((s) => s.id === selectedStreamId)?.name : ""}
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium">Select a class and stream</h3>
              <p className="text-muted-foreground mt-2">
                Choose a class, then a stream to view and mark student attendance.
              </p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
