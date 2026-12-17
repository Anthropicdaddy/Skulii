"use client";

import {
  getInvoicesAction,
  getPaymentsAction,
  recordPaymentAction,
} from "@/lib/actions/finance";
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
import { Plus } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { InvoiceDetails, PaymentDetails } from "@school-erp/db";

const METHODS = ["cash", "mpesa", "bank", "cheque", "other"];

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentDetails[]>([]);
  const [invoices, setInvoices] = useState<InvoiceDetails[]>([]);
  const [loading, setLoading] = useState(true);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    invoiceId: "",
    amount: "",
    method: "cash",
    reference: "",
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [paymentResult, invoiceResult] = await Promise.all([
        getPaymentsAction(),
        getInvoicesAction(),
      ]);
      setPayments(paymentResult);
      setInvoices(invoiceResult);
      setForm((f) => ({
        ...f,
        invoiceId:
          f.invoiceId ||
          invoiceResult.find(
            (i) => Number(i.total_amount) > Number(i.amount_paid),
          )?.id ||
          "",
      }));
    } catch {
      toast("Error", { description: "Failed to load payments" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const selectedInvoice = invoices.find((i) => i.id === form.invoiceId);
  const balance = selectedInvoice
    ? Number(selectedInvoice.total_amount) - Number(selectedInvoice.amount_paid)
    : 0;

  const openDialog = () => {
    const openInvoice = invoices.find(
      (i) => Number(i.total_amount) > Number(i.amount_paid),
    );
    setForm({
      invoiceId: openInvoice?.id ?? "",
      amount: openInvoice
        ? (
            Number(openInvoice.total_amount) - Number(openInvoice.amount_paid)
          ).toFixed(2)
        : "",
      method: "cash",
      reference: "",
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const result = await recordPaymentAction({
        invoiceId: form.invoiceId,
        amount: form.amount,
        method: form.method,
        reference: form.reference,
      });
      if (result.success) {
        toast("Payment recorded", {
          description: `Receipt ${result.data.receipt_number ?? ""}`,
        });
        setDialogOpen(false);
        await fetchData();
      } else {
        toast("Error", { description: result.error });
      }
    } catch {
      toast("Error", { description: "Failed to record payment" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Toaster />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Payments</h1>
          <p className="text-muted-foreground">
            Record cash, M-Pesa and bank payments
          </p>
        </div>
        <Button onClick={openDialog} disabled={invoices.length === 0}>
          <Plus className="w-4 h-4 mr-2" />
          Record Payment
        </Button>
      </div>

      <FinanceNav />

      <div className="rounded-md border bg-card p-6 space-y-6">
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Receipt</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell className="font-medium">
                    <Link
                      href={`/finance/receipts/${payment.id}`}
                      className="hover:underline"
                    >
                      {payment.receipt_number ?? "—"}
                    </Link>
                  </TableCell>
                  <TableCell>{payment.invoice_number}</TableCell>
                  <TableCell>
                    <span className="block">{payment.student_name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {payment.admission_number}
                    </span>
                  </TableCell>
                  <TableCell className="capitalize">
                    {payment.payment_method}
                  </TableCell>
                  <TableCell>
                    {payment.transaction_reference ?? "—"}
                  </TableCell>
                  <TableCell>{formatDate(payment.received_at)}</TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(payment.amount)}
                  </TableCell>
                </TableRow>
              ))}
              {!loading && payments.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No payments recorded yet.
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
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>Record Payment</DialogTitle>
              <DialogDescription>
                Payments immediately update the invoice balance and status
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Invoice</Label>
                <Select
                  value={form.invoiceId}
                  onValueChange={(v) => {
                    const invoice = invoices.find((i) => i.id === v);
                    const outstanding = invoice
                      ? Number(invoice.total_amount) -
                        Number(invoice.amount_paid)
                      : 0;
                    setForm((f) => ({
                      ...f,
                      invoiceId: v,
                      amount: outstanding.toFixed(2),
                    }));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select invoice" />
                  </SelectTrigger>
                  <SelectContent>
                    {invoices.map((invoice) => (
                      <SelectItem key={invoice.id} value={invoice.id}>
                        {invoice.invoice_number} — {invoice.student_name} (
                        {formatCurrency(
                          Number(invoice.total_amount) -
                            Number(invoice.amount_paid),
                        )}
                        )
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedInvoice && (
                  <p className="text-sm text-muted-foreground">
                    Outstanding balance: {formatCurrency(balance)}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="payment-amount">Amount (KSh)</Label>
                  <Input
                    id="payment-amount"
                    type="number"
                    min={0.01}
                    step="0.01"
                    value={form.amount}
                    onChange={(e) =>
                      setForm({ ...form, amount: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Method</Label>
                  <Select
                    value={form.method}
                    onValueChange={(v) =>
                      setForm((f) => ({ ...f, method: v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {METHODS.map((method) => (
                        <SelectItem key={method} value={method}>
                          {method.charAt(0).toUpperCase() + method.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="payment-reference">
                  Transaction Reference (optional)
                </Label>
                <Input
                  id="payment-reference"
                  value={form.reference}
                  onChange={(e) =>
                    setForm({ ...form, reference: e.target.value })
                  }
                  placeholder="e.g. M-Pesa code"
                />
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
                disabled={saving || !form.invoiceId || !form.amount}
              >
                {saving ? "Saving..." : "Record Payment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
