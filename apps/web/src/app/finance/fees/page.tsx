"use client";

import {
  createFeeStructureAction,
  deleteFeeStructureAction,
  getFeeStructuresAction,
} from "@/lib/actions/finance";
import {
  getAcademicContextAction,
  getSetupClassesAction,
} from "@/lib/actions/academics";
import FinanceNav from "@/components/finance-nav";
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
import { formatCurrency, formatDate } from "@/lib/format";
import { Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { ClassWithStreams, FeeStructureDetails } from "@school-erp/db";

const ALL = "__all__";

interface TermOption {
  id: string;
  name: string;
  is_current: boolean;
}

export default function FeesPage() {
  const [fees, setFees] = useState<FeeStructureDetails[]>([]);
  const [classes, setClasses] = useState<ClassWithStreams[]>([]);
  const [terms, setTerms] = useState<TermOption[]>([]);
  const [academicYearId, setAcademicYearId] = useState("");
  const [classFilter, setClassFilter] = useState(ALL);
  const [loading, setLoading] = useState(true);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    amount: "",
    classId: "",
    termId: "",
    dueDate: "",
  });

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] =
    useState<FeeStructureDetails | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    Promise.all([getSetupClassesAction(), getAcademicContextAction()])
      .then(([classResult, context]) => {
        setClasses(classResult);
        setTerms(
          context.terms.map((t) => ({
            id: t.id,
            name: t.name,
            is_current: t.is_current,
          })),
        );
        if (context.academicYear) setAcademicYearId(context.academicYear.id);
        const currentTerm = context.terms.find((t) => t.is_current);
        setForm((f) => ({
          ...f,
          classId: classResult[0]?.id ?? "",
          termId: currentTerm?.id ?? context.terms[0]?.id ?? "",
        }));
      })
      .catch(() => toast("Error", { description: "Failed to load setup data" }));
  }, []);

  const fetchFees = useCallback(async () => {
    setLoading(true);
    try {
      setFees(
        await getFeeStructuresAction({
          classId: classFilter === ALL ? undefined : classFilter,
        }),
      );
    } catch {
      toast("Error", { description: "Failed to load fee structures" });
    } finally {
      setLoading(false);
    }
  }, [classFilter]);

  useEffect(() => {
    fetchFees();
  }, [fetchFees]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!academicYearId) {
      toast("Error", { description: "No academic year configured" });
      return;
    }
    setSaving(true);
    try {
      const result = await createFeeStructureAction({
        ...form,
        academicYearId,
      });
      if (result.success) {
        toast("Success", { description: "Fee structure created" });
        setDialogOpen(false);
        setForm((f) => ({ ...f, name: "", amount: "", dueDate: "" }));
        await fetchFees();
      } else {
        toast("Error", { description: result.error });
      }
    } catch {
      toast("Error", { description: "Failed to create fee structure" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await deleteFeeStructureAction(deleteTarget.id);
      if (result.success) {
        toast("Success", { description: "Fee structure deleted" });
        await fetchFees();
      } else {
        toast("Error", { description: result.error });
      }
    } catch {
      toast("Error", { description: "Failed to delete fee structure" });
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
          <h1 className="text-2xl font-bold">Fee Structures</h1>
          <p className="text-muted-foreground">
            Define fees by class and term
          </p>
        </div>
        <Button
          onClick={() => {
            setForm((f) => ({
              ...f,
              classId: classFilter === ALL ? classes[0]?.id ?? "" : classFilter,
            }));
            setDialogOpen(true);
          }}
        >
          <Plus className="w-4 h-4 mr-2" />
          New Fee
        </Button>
      </div>

      <FinanceNav />

      <div className="rounded-md border bg-card p-6 space-y-6">
        <div className="max-w-xs space-y-2">
          <Label>Filter by class</Label>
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
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fee</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Term</TableHead>
                <TableHead>Due date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fees.map((fee) => (
                <TableRow key={fee.id}>
                  <TableCell className="font-medium">{fee.name}</TableCell>
                  <TableCell>{fee.class_name}</TableCell>
                  <TableCell>
                    {fee.term_name} · {fee.academic_year_name}
                  </TableCell>
                  <TableCell>{formatDate(fee.due_date)}</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(fee.amount)}
                  </TableCell>
                  <TableCell className="text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteTarget(fee);
                        setDeleteOpen(true);
                      }}
                      className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                      title="Delete fee structure"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && fees.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No fee structures defined yet.
                  </TableCell>
                </TableRow>
              )}
              {loading && (
                <TableRow>
                  <TableCell
                    colSpan={6}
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>New Fee Structure</DialogTitle>
              <DialogDescription>
                Add a fee item for a class and term
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="fee-name">Fee Name</Label>
                <Input
                  id="fee-name"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="e.g. Tuition Fee"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Class</Label>
                  <Select
                    value={form.classId}
                    onValueChange={(v) =>
                      setForm((f) => ({ ...f, classId: v }))
                    }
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
                <div className="space-y-2">
                  <Label>Term</Label>
                  <Select
                    value={form.termId}
                    onValueChange={(v) =>
                      setForm((f) => ({ ...f, termId: v }))
                    }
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
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fee-amount">Amount (KSh)</Label>
                  <Input
                    id="fee-amount"
                    type="number"
                    min={1}
                    step="0.01"
                    value={form.amount}
                    onChange={(e) =>
                      setForm({ ...form, amount: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fee-due">Due Date</Label>
                  <Input
                    id="fee-due"
                    type="date"
                    value={form.dueDate}
                    onChange={(e) =>
                      setForm({ ...form, dueDate: e.target.value })
                    }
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
                  !form.classId ||
                  !form.termId ||
                  !form.amount
                }
              >
                {saving ? "Saving..." : "Create Fee"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Fee Structure</DialogTitle>
            <DialogDescription>
              Delete &quot;{deleteTarget?.name}&quot;? Existing invoices are
              not affected.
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
