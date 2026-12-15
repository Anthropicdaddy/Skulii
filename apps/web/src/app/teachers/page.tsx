"use client";

import { getTeachersAction } from "@/lib/actions/teachers";
import { deleteTeacherAction } from "@/lib/actions/teachers";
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

export default function TeachersPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const [data, setData] = useState<any>(null);

  const fetchTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getTeachersAction({
        search: search || undefined,
        page,
        pageSize: Math.min(pageSize, 100),
        sortBy: "created_at",
        sortOrder: "desc",
      });
      setData(result);
    } catch (error) {
      toast("Error", { description: "Failed to load teachers" });
    } finally {
      setLoading(false);
    }
  }, [search, page, pageSize]);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const result = await deleteTeacherAction(id);
      if (result.success) {
        toast("Success", { description: "Teacher deactivated successfully" });
        setData(null);
        await fetchTeachers();
      } else {
        toast("Error", {
          description: result.error || "Failed to delete teacher",
        });
      }
    } catch (error) {
      toast("Error", { description: "Failed to delete teacher" });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Toaster />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Teachers & Staff</h1>
          <p className="text-muted-foreground">
            Manage teacher profiles and assignments
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button asChild>
            <a href="/teachers/create">
              <Plus className="w-4 h-4" />
              Add Teacher
            </a>
          </Button>
        </div>
      </div>

      <div className="rounded-md border bg-card p-6">
        <div className="relative mb-6">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by staff number..."
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Staff #</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Subjects</TableHead>
                <TableHead className="text-right">Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.data || []).map((teacher: any) => (
                <TableRow key={teacher.id}>
                  <TableCell className="font-medium">
                    {teacher.staff_number}
                  </TableCell>
                  <TableCell>{teacher.user_first_name || ""} {teacher.user_last_name || ""}</TableCell>
                  <TableCell>{teacher.user_email || "—"}</TableCell>
                  <TableCell>
                    {Array.isArray(teacher.subjects) && teacher.subjects.length > 0
                      ? teacher.subjects.map((s: any) => s.name).join(", ")
                      : "—"
                    }
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant={teacher.is_active ? "default" : "secondary"}>
                      {teacher.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => {
                          setDeletingId(teacher.id);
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
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No teachers found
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
            <DialogTitle>Deactivate Teacher</DialogTitle>
            <DialogDescription>
              Are you sure you want to deactivate this teacher?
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
              Deactivate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
