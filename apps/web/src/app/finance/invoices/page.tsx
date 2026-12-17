"use client";

import {
  createInvoiceAction,
  getFeeStructuresAction,
  getInvoicesAction,
} from "@/lib/actions/finance";
import { getAcademicContextAction } from "@/lib/actions/academics";
import { getStudentsAction } from "@/lib/actions/students";
import FinanceNav from "@/components/finance-nav";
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
import { formatCurrency, formatDate } from "@/lib/format";
import { Plus, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type {
  FeeStructureDetails,
  InvoiceDetails,
} from "@school-erp/db";

const ALL = "__all__";
const STATUSES = ["pending", "partial", "paid", "overdue", "refunded"];

interface StudentOption {
  id: string;
  admission_number: string;
  guardian_name: string;
}

interface TermOption {
  id: string;
  name: string;
  is_current: boolean;
}

function defaultDueDate() {
  const date = new Date();
  date.setDate(date.getDate() + 14);
  return date.toISOString().split("T")[0];
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceDetails[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [fees, setFees] = useState<FeeStructureDetails[]>([]);
  const [terms, setTerms] = useState<TermOption[]>([]);
  const [academicYearId, setAcademicYearId] = useState("");
  const [statusFilter, setStatusFilter] = useState(ALL);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    studentId: "",
    termId: "",
    feeStructureId: ALL,
    amount: "",
    dueDate: defaultDueDate(),
  });

  useEffect(() => {
    Promise.all([
      getStudentsAction({ page: 1, pageSize: 100, isActive: true }),
      getFeeStructuresAction(),
      getAcademicContextAction(),
    ])
      .then(([studentResult, feeResult, context]) => {
        setStudents(
          (studentResult.data ?? []).map((s: any) => ({
            id: s.id,
            admission_number: s.admission_number,
            guardian_name: s.guardian_name,
          })),
        );
        setFees(feeResult);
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
          studentId: studentResult.data?.[0]?.id ?? "",
          termId: currentTerm?.id ?? context.terms[0]?.id ?? "",
        }));
      })
      .catch(() => toast("Error", { description: "Failed to load form data" }));
  }, []);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      setInvoices(
        await getInvoicesAction({
          status: statusFilter === ALL ? undefined : statusFilter,
          search: search.trim() || undefined,
        }),
      );
    } catch {
      toast("Error", { description: "Failed to load invoices" });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(fetchInvoices, 200);
    return () => clearTimeout(timer);
  }, [fetchInvoices]);

  const handleFeeChange = (feeId: string) => {
    const fee = fees.find((f) => f.id === feeId);
    setForm((f) => ({
      ...f,
      feeStructureId: feeId,
      amount: fee?.amount ?? f.amount,
      dueDate: fee?.due_date
        ? new Date(fee.due_date).toISOString().split("T")[0]
        : f.dueDate,
      termId: fee?.term_id ?? f.termId,
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!academicYearId) {
      toast("Error", { description: "No academic year configured" });
      return;
    }
    setSaving(true);
    try {
      const result = await createInvoiceAction({
        studentId: form.studentId,
        academicYearId,
        termId: form.termId,
        amount: form.amount,
        dueDate: form.dueDate,
      });
      if (result.success) {
        toast("Success", {
          description: `Invoice ${result.data.invoice_number} created`,
        });
        setDialogOpen(false);
        await fetchInvoices();
      } else {
        toast("Error", { description: result.error });
      }
    } catch {
      toast("Error", { description: "Failed to create invoice" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Toaster />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Invoices</h1>
          <p className="text-muted-foreground">
            Issue fee invoices and track balances
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          New Invoice
        </Button>
      </div>

      <FinanceNav />

      <div className="rounded-md border bg-card p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search invoice or student"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All Statuses</SelectItem>
              {STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Due</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="font-medium">
                    {invoice.invoice_number}
                  </TableCell>
                  <TableCell>
                    <span className="block">{invoice.student_name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {invoice.admission_number}
                    </span>
                  </TableCell>
                  <TableCell>{invoice.class_name ?? "—"}</TableCell>
                  <TableCell>{formatDate(invoice.due_date)}</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(invoice.total_amount)}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(
                      Number(invoice.total_amount) -
                        Number(invoice.amount_paid),
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{invoice.status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && invoices.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No invoices found.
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>New Invoice</DialogTitle>
              <DialogDescription>
                Issue an invoice manually or from a fee structure
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Student</Label>
                <Select
                  value={form.studentId}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, studentId: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select student" />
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
              <div className="space-y-2">
                <Label>Fee Structure (optional)</Label>
                <Select
                  value={form.feeStructureId}
                  onValueChange={handleFeeChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Custom amount" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>Custom amount</SelectItem>
                    {fees.map((fee) => (
                      <SelectItem key={fee.id} value={fee.id}>
                        {fee.name} — {fee.class_name} ({formatCurrency(fee.amount)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-3 gap-4">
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
                <div className="space-y-2">
                  <Label htmlFor="invoice-amount">Amount (KSh)</Label>
                  <Input
                    id="invoice-amount"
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
                  <Label htmlFor="invoice-due">Due Date</Label>
                  <Input
                    id="invoice-due"
                    type="date"
                    value={form.dueDate}
                    onChange={(e) =>
                      setForm({ ...form, dueDate: e.target.value })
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
                  !form.studentId ||
                  !form.termId ||
                  !form.amount ||
                  !form.dueDate
                }
              >
                {saving ? "Creating..." : "Create Invoice"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
