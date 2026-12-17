"use client";

import { getPaymentReceiptAction } from "@/lib/actions/finance";
import { Button } from "@/components/ui/button";
import { toast, Toaster } from "@/components/ui/toast";
import { formatCurrency, formatDate } from "@/lib/format";
import { ArrowLeft, Printer } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReceiptDetails } from "@school-erp/db";

export default function ReceiptPage() {
  const params = useParams<{ id: string }>();
  const [receipt, setReceipt] = useState<ReceiptDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getPaymentReceiptAction(params.id)
      .then((result) => {
        if (!result) toast("Error", { description: "Receipt not found" });
        setReceipt(result);
      })
      .catch(() => toast("Error", { description: "Failed to load receipt" }))
      .finally(() => setLoading(false));
  }, [params.id]);

  return (
    <div className="space-y-6">
      <Toaster />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
        <Link
          href="/finance/payments"
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Payments
        </Link>
        <Button onClick={() => window.print()}>
          <Printer className="w-4 h-4 mr-2" />
          Print Receipt
        </Button>
      </div>

      <div className="mx-auto max-w-2xl rounded-md border bg-card p-10 shadow-sm">
        {receipt ? (
          <>
            <div className="text-center space-y-1 border-b pb-6">
              <h1 className="text-2xl font-bold uppercase tracking-wide">
                {receipt.school_name}
              </h1>
              <p className="text-sm text-muted-foreground">Payment Receipt</p>
            </div>

            <div className="grid grid-cols-2 gap-6 py-6 text-sm">
              <div>
                <p className="text-muted-foreground">Receipt Number</p>
                <p className="font-medium">{receipt.receipt_number ?? "—"}</p>
              </div>
              <div className="text-right">
                <p className="text-muted-foreground">Date</p>
                <p className="font-medium">
                  {formatDate(receipt.received_at)}
                </p>
              </div>
            </div>

            <div className="space-y-2 border-y py-6 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Student</span>
                <span className="font-medium">{receipt.student_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Admission Number</span>
                <span className="font-medium">{receipt.admission_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Class</span>
                <span className="font-medium">{receipt.class_name ?? "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Invoice</span>
                <span className="font-medium">{receipt.invoice_number}</span>
              </div>
            </div>

            <div className="space-y-2 py-6 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Payment Method</span>
                <span className="font-medium capitalize">
                  {receipt.payment_method}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Transaction Reference</span>
                <span className="font-medium">
                  {receipt.transaction_reference ?? "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Invoice Total</span>
                <span className="font-medium">
                  {formatCurrency(receipt.invoice_total)}
                </span>
              </div>
              <div className="flex justify-between text-lg font-bold">
                <span>Amount Received</span>
                <span>{formatCurrency(receipt.amount)}</span>
              </div>
            </div>

            <p className="border-t pt-6 text-center text-xs text-muted-foreground">
              Thank you for your payment.
            </p>
          </>
        ) : (
          <p className="py-16 text-center text-muted-foreground">
            {loading ? "Loading receipt..." : "Receipt not found."}
          </p>
        )}
      </div>
    </div>
  );
}
