"use client";

import {
  getFinanceSummaryAction,
  getInvoicesAction,
  getPaymentsAction,
} from "@/lib/actions/finance";
import FinanceNav from "@/components/finance-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { ArrowDownRight, ArrowUpRight, CreditCard, Receipt } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { InvoiceDetails, PaymentDetails } from "@school-erp/db";

export default function FinanceOverviewPage() {
  const [summary, setSummary] = useState({
    totalBilled: 0,
    totalPaid: 0,
    outstanding: 0,
    invoiceCount: 0,
    overdueCount: 0,
    paymentCount: 0,
    collectedToday: 0,
  });
  const [invoices, setInvoices] = useState<InvoiceDetails[]>([]);
  const [payments, setPayments] = useState<PaymentDetails[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getFinanceSummaryAction(),
      getInvoicesAction(),
      getPaymentsAction(),
    ])
      .then(([summaryResult, invoiceResult, paymentResult]) => {
        setSummary(summaryResult);
        setInvoices(invoiceResult.slice(0, 5));
        setPayments(paymentResult.slice(0, 5));
      })
      .catch(() => toast("Error", { description: "Failed to load finance data" }))
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    {
      label: "Total billed",
      value: formatCurrency(summary.totalBilled),
      icon: Receipt,
    },
    {
      label: "Total collected",
      value: formatCurrency(summary.totalPaid),
      icon: ArrowDownRight,
    },
    {
      label: "Outstanding",
      value: formatCurrency(summary.outstanding),
      icon: ArrowUpRight,
    },
    {
      label: "Collected today",
      value: formatCurrency(summary.collectedToday),
      icon: CreditCard,
    },
  ];

  return (
    <div className="space-y-6">
      <Toaster />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Finance</h1>
          <p className="text-muted-foreground">
            Fee structures, invoices, payments and balances
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/finance/fees">Manage Fees</Link>
          </Button>
          <Button asChild>
            <Link href="/finance/invoices">New Invoice</Link>
          </Button>
        </div>
      </div>

      <FinanceNav />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-md border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{card.label}</p>
              <card.icon className="w-4 h-4 text-muted-foreground" />
            </div>
            <p className="mt-2 text-2xl font-bold">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
        <span>{summary.invoiceCount} invoices</span>
        <span>·</span>
        <span>{summary.paymentCount} payments</span>
        <span>·</span>
        <span className="text-destructive">
          {summary.overdueCount} overdue
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="rounded-md border bg-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent Invoices</h2>
            <Button asChild variant="ghost" size="sm">
              <Link href="/finance/invoices">View all</Link>
            </Button>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Student</TableHead>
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
                    <TableCell>{invoice.student_name}</TableCell>
                    <TableCell className="text-right">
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
                      colSpan={4}
                      className="h-24 text-center text-muted-foreground"
                    >
                      No invoices yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="rounded-md border bg-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent Payments</h2>
            <Button asChild variant="ghost" size="sm">
              <Link href="/finance/payments">View all</Link>
            </Button>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Receipt</TableHead>
                  <TableHead>Student</TableHead>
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
                    <TableCell>{payment.student_name}</TableCell>
                    <TableCell>{formatDate(payment.received_at)}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(payment.amount)}
                    </TableCell>
                  </TableRow>
                ))}
                {!loading && payments.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="h-24 text-center text-muted-foreground"
                    >
                      No payments recorded yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  );
}
