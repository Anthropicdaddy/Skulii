"use client";

import { getAttendanceAction } from "@/lib/actions/attendance";
import { getAttendanceStatsAction } from "@/lib/actions/attendance";
import { getClassesAction } from "@/lib/actions/attendance";
import { Badge } from "@/components/ui/badge";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast, Toaster } from "@/components/ui/toast";
import { Calendar, Search, Filter } from "lucide-react";
import { useState, useCallback, useEffect } from "react";

type AttendanceStatus = "present" | "absent" | "late" | "excused" | "all";

const STATUS_CONFIG: Record<AttendanceStatus, string> = {
  present: "bg-emerald-500/10 text-emerald-700 border-emerald-200",
  absent: "bg-rose-500/10 text-rose-700 border-rose-200",
  late: "bg-amber-500/10 text-amber-700 border-amber-200",
  excused: "bg-blue-500/10 text-blue-700 border-blue-200",
  all: "bg-muted text-muted-foreground",
};

const STATUS_TO_BADGE: Record<AttendanceStatus, "default" | "destructive" | "outline" | "secondary" | "success" | "warning"> = {
  present: "success",
  absent: "destructive",
  late: "warning",
  excused: "secondary",
  all: "outline",
};

export default function AttendanceReportsPage() {
  const [classes, setClasses] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<AttendanceStatus>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [loading, setLoading] = useState(false);

  const [data, setData] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [result, statsResult] = await Promise.all([
        getAttendanceAction({
          classId: selectedClassId || undefined,
          status: selectedStatus === "all" ? undefined : selectedStatus,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          page,
          pageSize: Math.min(pageSize, 100),
        }),
        getAttendanceStatsAction({
          classId: selectedClassId || undefined,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
        }),
      ]);

      setData(result);
      setStats(statsResult);
    } catch (error) {
      toast("Error", { description: "Failed to load attendance data" });
    } finally {
      setLoading(false);
    }
  }, [selectedClassId, selectedStatus, dateFrom, dateTo, page, pageSize]);

  const loadClasses = useCallback(async () => {
    try {
      const result = await getClassesAction();
      setClasses(result || []);
    } catch (error) {
      toast("Error", { description: "Failed to load classes" });
    }
  }, []);

  useEffect(() => {
    loadClasses();
    fetchData();
  }, [loadClasses, fetchData]);

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="space-y-6">
      <Toaster />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Attendance Reports</h1>
          <p className="text-muted-foreground">
            View and analyze attendance records
          </p>
        </div>
      </div>

      {/* Stats cards */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-5">
          <div className="rounded-md border bg-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Records</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Calendar className="h-6 w-6 text-muted-foreground" />
            </div>
          </div>
          <div className="rounded-md border bg-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Present</p>
                <p className="text-2xl font-bold">{stats.present}</p>
              </div>
              <Badge variant="success">Present</Badge>
            </div>
          </div>
          <div className="rounded-md border bg-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Absent</p>
                <p className="text-2xl font-bold">{stats.absent}</p>
              </div>
              <Badge variant="destructive">Absent</Badge>
            </div>
          </div>
          <div className="rounded-md border bg-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Late</p>
                <p className="text-2xl font-bold">{stats.late}</p>
              </div>
              <Badge variant="warning">Late</Badge>
            </div>
          </div>
          <div className="rounded-md border bg-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Excused</p>
                <p className="text-2xl font-bold">{stats.excused}</p>
              </div>
              <Badge variant="secondary">Excused</Badge>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="rounded-md border bg-card p-6">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="space-y-2">
            <Label htmlFor="class-filter">Class</Label>
            <Select
              onValueChange={(value) => {
                setSelectedClassId(value);
                setPage(1);
              }}
              defaultValue={selectedClassId || undefined}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Classes" />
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
            <Label htmlFor="status-filter">Status</Label>
            <Select
              onValueChange={(value) => {
                setSelectedStatus(value as AttendanceStatus);
                setPage(1);
              }}
              defaultValue={selectedStatus}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="present">Present</SelectItem>
                <SelectItem value="absent">Absent</SelectItem>
                <SelectItem value="late">Late</SelectItem>
                <SelectItem value="excused">Excused</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="date-from">From</Label>
            <Input
              id="date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="date-to">To</Label>
            <Input
              id="date-to"
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="flex items-end">
            <Button
              type="button"
              onClick={() => {
                setSelectedClassId("");
                setSelectedStatus("all");
                setDateFrom("");
                setDateTo("");
                setPage(1);
              }}
              variant="outline"
            >
              <Filter className="w-4 h-4 mr-2" />
              Reset
            </Button>
          </div>
        </div>
      </div>

      {/* Data table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Student</TableHead>
              <TableHead>Admission #</TableHead>
              <TableHead>Class / Stream</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead>Marked By</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data?.data || []).map((record: any) => (
              <TableRow key={record.id}>
                <TableCell>
                  {new Date(record.date).toLocaleDateString()}
                </TableCell>
                <TableCell className="font-medium">{record.admission_number}</TableCell>
                <TableCell>{record.admission_number}</TableCell>
                <TableCell>
                  {record.class_name || "—"}
                  {record.stream_name ? ` / ${record.stream_name}` : ""}
                </TableCell>
                <TableCell className="text-center">
                  <Badge variant={STATUS_TO_BADGE[record.status as AttendanceStatus] || "default"}>
                    {record.status?.charAt(0).toUpperCase() + record.status?.slice(1)}
                  </Badge>
                </TableCell>
                <TableCell>
                  {record.marked_by_first_name && record.marked_by_last_name
                    ? `${record.marked_by_first_name} ${record.marked_by_last_name}`
                    : "—"}
                </TableCell>
              </TableRow>
            ))}
            {(data?.data?.length || 0) === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  No attendance records found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {data && (
        <div className="flex items-center justify-between pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            Showing <b>{data.data.length}</b> of <b>{data.total}</b> records
          </div>
          <div className="flex items-center gap-2">
            <button
              disabled={page === 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-md px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Previous
            </button>
            <button
              disabled={page >= data.totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-md px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
