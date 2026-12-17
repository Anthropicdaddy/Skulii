"use server";

import { requireOrganization } from "./auth";
import {
  getFeeStructures,
  createFeeStructure,
  deleteFeeStructure,
  getInvoices,
  createInvoice,
  getPayments,
  recordPayment,
  getPaymentReceipt,
  getFinanceSummary,
  type InvoiceFilters,
  type CreateFeeStructureInput,
  type CreateInvoiceInput,
  type RecordPaymentInput,
} from "@school-erp/db";

export async function getFinanceSummaryAction() {
  const { organizationId } = await requireOrganization();
  return getFinanceSummary(organizationId);
}

export async function getFeeStructuresAction(
  filters: { classId?: string; termId?: string } = {},
) {
  const { organizationId } = await requireOrganization();
  return getFeeStructures(organizationId, filters);
}

export async function createFeeStructureAction(input: CreateFeeStructureInput) {
  const { organizationId } = await requireOrganization();

  if (!input.name.trim() || Number(input.amount) <= 0) {
    return { success: false as const, error: "Name and a valid amount are required" };
  }

  try {
    const created = await createFeeStructure(organizationId, input);
    if (!created) {
      return { success: false as const, error: "Invalid class, year or term" };
    }
    return { success: true as const, data: created };
  } catch (error) {
    console.error("Create fee structure error:", error);
    return { success: false as const, error: "Failed to create fee structure" };
  }
}

export async function deleteFeeStructureAction(feeStructureId: string) {
  const { organizationId } = await requireOrganization();

  try {
    const deleted = await deleteFeeStructure(organizationId, feeStructureId);
    if (!deleted) {
      return { success: false as const, error: "Fee structure not found" };
    }
    return { success: true as const };
  } catch (error) {
    console.error("Delete fee structure error:", error);
    return { success: false as const, error: "Failed to delete fee structure" };
  }
}

export async function getInvoicesAction(filters: InvoiceFilters = {}) {
  const { organizationId } = await requireOrganization();
  return getInvoices(organizationId, filters);
}

export async function createInvoiceAction(input: CreateInvoiceInput) {
  const { organizationId } = await requireOrganization();

  if (Number(input.amount) <= 0 || !input.dueDate) {
    return { success: false as const, error: "Amount and due date are required" };
  }

  try {
    const created = await createInvoice(organizationId, input);
    if (!created) {
      return { success: false as const, error: "Invalid student, year or term" };
    }
    return { success: true as const, data: created };
  } catch (error) {
    console.error("Create invoice error:", error);
    return { success: false as const, error: "Failed to create invoice" };
  }
}

export async function getPaymentsAction(filters: { studentId?: string } = {}) {
  const { organizationId } = await requireOrganization();
  return getPayments(organizationId, filters);
}

export async function recordPaymentAction(input: RecordPaymentInput) {
  const { organizationId, userId } = await requireOrganization();

  try {
    return await recordPayment(organizationId, {
      ...input,
      receivedBy: userId,
    });
  } catch (error) {
    console.error("Record payment error:", error);
    return { success: false as const, error: "Failed to record payment" };
  }
}

export async function getPaymentReceiptAction(paymentId: string) {
  const { organizationId } = await requireOrganization();
  return getPaymentReceipt(organizationId, paymentId);
}
