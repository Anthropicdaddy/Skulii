"use client";

import {
  createClassAction,
  createStreamAction,
  deleteClassAction,
  deleteStreamAction,
  getSetupClassesAction,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast, Toaster } from "@/components/ui/toast";
import { Plus, Trash2, Layers } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { ClassWithStreams } from "@school-erp/db";

export default function SetupClassesPage() {
  const [classes, setClasses] = useState<ClassWithStreams[]>([]);
  const [loading, setLoading] = useState(true);

  // New class dialog
  const [classDialogOpen, setClassDialogOpen] = useState(false);
  const [className, setClassName] = useState("");
  const [classLevel, setClassLevel] = useState("");
  const [savingClass, setSavingClass] = useState(false);

  // New stream dialog
  const [streamDialogOpen, setStreamDialogOpen] = useState(false);
  const [streamClassId, setStreamClassId] = useState<string | null>(null);
  const [streamName, setStreamName] = useState("");
  const [savingStream, setSavingStream] = useState(false);

  // Delete confirmation
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "class" | "stream";
    id: string;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchClasses = useCallback(async () => {
    try {
      const result = await getSetupClassesAction();
      setClasses(result);
    } catch (error) {
      toast("Error", { description: "Failed to load classes" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClasses();
  }, [fetchClasses]);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingClass(true);
    try {
      const result = await createClassAction({
        name: className,
        level: Number(classLevel),
      });
      if (result.success) {
        toast("Success", { description: "Class created" });
        setClassDialogOpen(false);
        setClassName("");
        setClassLevel("");
        await fetchClasses();
      } else {
        toast("Error", { description: result.error });
      }
    } catch {
      toast("Error", { description: "Failed to create class" });
    } finally {
      setSavingClass(false);
    }
  };

  const handleCreateStream = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!streamClassId) return;
    setSavingStream(true);
    try {
      const result = await createStreamAction(streamClassId, {
        name: streamName,
      });
      if (result.success) {
        toast("Success", { description: "Stream created" });
        setStreamDialogOpen(false);
        setStreamName("");
        setStreamClassId(null);
        await fetchClasses();
      } else {
        toast("Error", { description: result.error });
      }
    } catch {
      toast("Error", { description: "Failed to create stream" });
    } finally {
      setSavingStream(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result =
        deleteTarget.type === "class"
          ? await deleteClassAction(deleteTarget.id)
          : await deleteStreamAction(deleteTarget.id);

      if (result.success) {
        toast("Success", { description: `${deleteTarget.type} deleted` });
        await fetchClasses();
      } else {
        toast("Error", { description: result.error });
      }
    } catch {
      toast("Error", { description: "Failed to delete" });
    } finally {
      setDeleting(false);
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <Toaster />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Classes & Streams</h1>
          <p className="text-muted-foreground">
            Organize your school into classes and streams
          </p>
        </div>
        <Button onClick={() => setClassDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Class
        </Button>
      </div>

      <div className="rounded-md border bg-card p-6">
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Class</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Streams</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {classes.map((cls) => (
                <TableRow key={cls.id}>
                  <TableCell className="font-medium">{cls.name}</TableCell>
                  <TableCell>{cls.level}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1.5">
                      {cls.streams.length === 0 && (
                        <span className="text-muted-foreground text-xs">
                          No streams
                        </span>
                      )}
                      {cls.streams.map((stream) => (
                        <Badge
                          key={stream.id}
                          variant="secondary"
                          className="gap-1"
                        >
                          {stream.name}
                          <button
                            onClick={() => {
                              setDeleteTarget({
                                type: "stream",
                                id: stream.id,
                                label: `${cls.name} – ${stream.name}`,
                              });
                              setDeleteDialogOpen(true);
                            }}
                            className="hover:text-destructive"
                            title="Delete stream"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => {
                          setStreamClassId(cls.id);
                          setStreamName("");
                          setStreamDialogOpen(true);
                        }}
                        className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                        title="Add stream"
                      >
                        <Layers className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setDeleteTarget({
                            type: "class",
                            id: cls.id,
                            label: cls.name,
                          });
                          setDeleteDialogOpen(true);
                        }}
                        className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                        title="Delete class"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && classes.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No classes yet. Create your first class to get started.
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

      {/* New class dialog */}
      <Dialog open={classDialogOpen} onOpenChange={setClassDialogOpen}>
        <DialogContent>
          <form onSubmit={handleCreateClass}>
            <DialogHeader>
              <DialogTitle>New Class</DialogTitle>
              <DialogDescription>
                Add a class such as &quot;Grade 1&quot; or &quot;Form 2&quot;
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="class-name">Class Name</Label>
                <Input
                  id="class-name"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="e.g. Grade 3"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="class-level">Level (1–12)</Label>
                <Input
                  id="class-level"
                  type="number"
                  min={1}
                  max={12}
                  value={classLevel}
                  onChange={(e) => setClassLevel(e.target.value)}
                  placeholder="e.g. 3"
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setClassDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingClass}>
                {savingClass ? "Saving..." : "Create Class"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* New stream dialog */}
      <Dialog open={streamDialogOpen} onOpenChange={setStreamDialogOpen}>
        <DialogContent>
          <form onSubmit={handleCreateStream}>
            <DialogHeader>
              <DialogTitle>New Stream</DialogTitle>
              <DialogDescription>
                Add a stream such as &quot;A&quot; or &quot;Blue&quot;
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="stream-name">Stream Name</Label>
                <Input
                  id="stream-name"
                  value={streamName}
                  onChange={(e) => setStreamName(e.target.value)}
                  placeholder="e.g. A"
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStreamDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingStream}>
                {savingStream ? "Saving..." : "Create Stream"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deleteTarget?.type}</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{deleteTarget?.label}
              &quot;? This will also remove any related records and cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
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
