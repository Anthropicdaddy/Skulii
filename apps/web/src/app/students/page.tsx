"use client";

import { getStudentsAction } from "@/lib/actions/students";
import { deleteStudentAction } from "@/lib/actions/students";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Plus, Search, Trash2 } from "lucide-react";
import { useState, useCallback } from "react";

export default function StudentsPage() {
  const [search, setSearch] = useState("");
  const [streamFilter, setStreamFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [isActiveFilter, setIsActiveFilter] = useState("true");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const [data, setData] = useState<any>(null);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getStudentsAction({
        search: search || undefined,
        streamId: streamFilter || undefined,
        classId: classFilter || undefined,
        isActive:
          isActiveFilter === "true"
            ? true
            : isActiveFilter === "false"
              ? false
              : undefined,
        page,
        pageSize: Math.min(pageSize, 100),
        sortBy: "created_at",
        sortOrder: "desc",
      });
      setData(result);
    } catch (error) {
      toast("Error", { description: "Failed to load students" });
    } finally {
      setLoading(false);
    }
  }, [search, streamFilter, classFilter, isActiveFilter, page, pageSize]);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const result = await deleteStudentAction(id);
      if (result.success) {
        toast("Success", { description: "Student deleted successfully" });
        setData(null);
        await fetchStudents();
      } else {
        toast("Error", {
          description: result.error || "Failed to delete student",
        });
      }
    } catch (error) {
      toast("Error", { description: "Failed to delete student" });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Toaster />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Students</h1>
          <p className="text-muted-foreground">
            Manage student records and enrollment
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button asChild>
            <a href="/students/create">
              <Plus className="w-4 h-4" />
              Add Student
            </a>
          </Button>
        </div>
      </div>

      <div className="rounded-md border bg-card p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by admission number..."
              value={search}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9"
            />
          </div>
          <div className="relative">
            <Label htmlFor="class-filter" className="sr-only">
              Class
            </Label>
            <Select
              onValueChange={(value: string) => {
                setClassFilter(value);
                setPage(1);
              }}
              defaultValue={classFilter || undefined}
            >
              <SelectTrigger id="class-filter">
                <SelectValue placeholder="Class" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Classes</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="relative">
            <Label htmlFor="stream-filter" className="sr-only">
              Stream
            </Label>
            <Select
              onValueChange={(value: string) => {
                setStreamFilter(value);
                setPage(1);
              }}
              defaultValue={streamFilter || undefined}
            >
              <SelectTrigger id="stream-filter">
                <SelectValue placeholder="Stream" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Streams</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Select
            onValueChange={(value: string) => {
              setIsActiveFilter(value);
              setPage(1);
            }}
            defaultValue={isActiveFilter}
          >
            <SelectTrigger>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="true">Active</SelectItem>
              <SelectItem value="false">Inactive</SelectItem>
              <SelectItem value="all">All</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Admission #</TableHead>
                <TableHead>Guardian</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Stream / Class</TableHead>
                <TableHead>Enrolled</TableHead>
                <TableHead className="text-right">Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.data || []).map((student: any) => (
                <TableRow key={student.id}>
                  <TableCell className="font-medium">
                    {student.admission_number}
                  </TableCell>
                  <TableCell>{student.guardian_name}</TableCell>
                  <TableCell>{student.guardian_phone}</TableCell>
                  <TableCell>
                    {student.stream_name || "—"}
                    {student.class_name ? ` (${student.class_name})` : ""}
                  </TableCell>
                  <TableCell>
                    {new Date(
                      student.enrollment_date,
                    ).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant={student.is_active ? "default" : "secondary"}>
                      {student.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => {
                          setDeletingId(student.id);
                          setOpen(true);
                        }}
                        className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {(data?.data?.length || 0) === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                    No students found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex items-center justify-between pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            Showing <b>{data?.data?.length || 0}</b> of{" "}
            <b>{data?.total || 0}</b>
          </div>
          <div className="flex items-center gap-2">
            <button
              disabled={page === 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              className={
                data
                  ? "rounded-md px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none bg-primary text-primary-foreground hover:bg-primary/90"
                  : "rounded-md px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none bg-input text-foreground"
              }
            >
              Previous
            </button>
            <button
              disabled={page >= (data?.totalPages || 1) || loading}
              onClick={() => setPage((p) => p + 1)}
              className={
                data
                  ? "rounded-md px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none bg-primary text-primary-foreground hover:bg-primary/90"
                  : "rounded-md px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none bg-input text-foreground"
              }
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button className="hidden" />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Student</DialogTitle>
            <DialogDescription>
              Are you sure you want to deactivate this student? This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (deletingId) handleDelete(deletingId);
                setOpen(false);
              }}
              disabled={deletingId === null}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
