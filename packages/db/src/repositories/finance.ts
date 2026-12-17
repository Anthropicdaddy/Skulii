import { db } from "../client";
import {
  academicYears,
  feeStructures,
  invoices,
  organizations,
  payments,
  schoolClasses,
  streams,
  students,
  terms,
  users,
} from "../schema";
import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";

const studentName = sql<string>`coalesce(nullif(trim(concat(${users.first_name}, ' ', ${users.last_name})), ''), ${students.admission_number})`;

export interface FeeStructureDetails {
  id: string;
  name: string;
  amount: string;
  due_date: Date | null;
  is_active: boolean;
  class_id: string;
  class_name: string;
  academic_year_id: string;
  academic_year_name: string;
  term_id: string;
  term_name: string;
}

export async function getFeeStructures(
  organizationId: string,
  filters: { classId?: string; termId?: string } = {},
): Promise<FeeStructureDetails[]> {
  const conditions = [eq(feeStructures.organization_id, organizationId)];
  if (filters.classId) {
    conditions.push(eq(feeStructures.class_id, filters.classId));
  }
  if (filters.termId) {
    conditions.push(eq(feeStructures.term_id, filters.termId));
  }

  return db
    .select({
      id: feeStructures.id,
      name: feeStructures.name,
      amount: feeStructures.amount,
      due_date: feeStructures.due_date,
      is_active: feeStructures.is_active,
      class_id: feeStructures.class_id,
      class_name: schoolClasses.name,
      academic_year_id: feeStructures.academic_year_id,
      academic_year_name: academicYears.name,
      term_id: feeStructures.term_id,
      term_name: terms.name,
    })
    .from(feeStructures)
    .innerJoin(schoolClasses, eq(feeStructures.class_id, schoolClasses.id))
    .innerJoin(academicYears, eq(feeStructures.academic_year_id, academicYears.id))
    .innerJoin(terms, eq(feeStructures.term_id, terms.id))
    .where(and(...conditions))
    .orderBy(asc(schoolClasses.level), asc(feeStructures.name));
}

export interface CreateFeeStructureInput {
  classId: string;
  academicYearId: string;
  termId: string;
  name: string;
  amount: string;
  dueDate?: string;
}

export async function createFeeStructure(
  organizationId: string,
  input: CreateFeeStructureInput,
) {
  const [cls] = await db
    .select({ id: schoolClasses.id })
    .from(schoolClasses)
    .where(
      and(
        eq(schoolClasses.id, input.classId),
        eq(schoolClasses.organization_id, organizationId),
      ),
    )
    .limit(1);

  const [year] = await db
    .select({ id: academicYears.id })
    .from(academicYears)
    .where(
      and(
        eq(academicYears.id, input.academicYearId),
        eq(academicYears.organization_id, organizationId),
      ),
    )
    .limit(1);

  const [term] = await db
    .select({ id: terms.id })
    .from(terms)
    .innerJoin(academicYears, eq(terms.academic_year_id, academicYears.id))
    .where(
      and(
        eq(terms.id, input.termId),
        eq(terms.academic_year_id, input.academicYearId),
        eq(academicYears.organization_id, organizationId),
      ),
    )
    .limit(1);

  if (!cls || !year || !term) return null;

  const [created] = await db
    .insert(feeStructures)
    .values({
      organization_id: organizationId,
      class_id: input.classId,
      academic_year_id: input.academicYearId,
      term_id: input.termId,
      name: input.name.trim(),
      amount: input.amount,
      due_date: input.dueDate ? new Date(input.dueDate) : null,
    })
    .returning();

  return created;
}

export async function deleteFeeStructure(
  organizationId: string,
  feeStructureId: string,
) {
  const deleted = await db
    .delete(feeStructures)
    .where(
      and(
        eq(feeStructures.id, feeStructureId),
        eq(feeStructures.organization_id, organizationId),
      ),
    )
    .returning({ id: feeStructures.id });
  return deleted[0] ?? null;
}

export interface InvoiceDetails {
  id: string;
  invoice_number: string;
  student_id: string;
  student_name: string;
  admission_number: string;
  class_name: string | null;
  term_name: string;
  total_amount: string;
  amount_paid: string;
  status: string;
  due_date: Date;
  issued_at: Date;
}

export interface InvoiceFilters {
  status?: string;
  studentId?: string;
  termId?: string;
  search?: string;
}

export async function getInvoices(
  organizationId: string,
  filters: InvoiceFilters = {},
): Promise<InvoiceDetails[]> {
  const conditions = [eq(invoices.organization_id, organizationId)];
  if (filters.status) conditions.push(eq(invoices.status, filters.status as any));
  if (filters.studentId) conditions.push(eq(invoices.student_id, filters.studentId));
  if (filters.termId) conditions.push(eq(invoices.term_id, filters.termId));
  if (filters.search) {
    const pattern = `%${filters.search}%`;
    conditions.push(
      or(
        ilike(invoices.invoice_number, pattern),
        ilike(students.admission_number, pattern),
        ilike(users.first_name, pattern),
        ilike(users.last_name, pattern),
      )!,
    );
  }

  return db
    .select({
      id: invoices.id,
      invoice_number: invoices.invoice_number,
      student_id: invoices.student_id,
      student_name: studentName,
      admission_number: students.admission_number,
      class_name: schoolClasses.name,
      term_name: terms.name,
      total_amount: invoices.total_amount,
      amount_paid: invoices.amount_paid,
      status: invoices.status,
      due_date: invoices.due_date,
      issued_at: invoices.issued_at,
    })
    .from(invoices)
    .innerJoin(students, eq(invoices.student_id, students.id))
    .leftJoin(users, eq(students.user_id, users.id))
    .leftJoin(streams, eq(students.stream_id, streams.id))
    .leftJoin(schoolClasses, eq(streams.class_id, schoolClasses.id))
    .innerJoin(terms, eq(invoices.term_id, terms.id))
    .where(and(...conditions))
    .orderBy(desc(invoices.issued_at));
}

export interface CreateInvoiceInput {
  studentId: string;
  academicYearId: string;
  termId: string;
  amount: string;
  dueDate: string;
}

export async function createInvoice(
  organizationId: string,
  input: CreateInvoiceInput,
) {
  const [student] = await db
    .select({ id: students.id })
    .from(students)
    .where(
      and(
        eq(students.id, input.studentId),
        eq(students.organization_id, organizationId),
      ),
    )
    .limit(1);
  if (!student) return null;

  const [year] = await db
    .select({ id: academicYears.id })
    .from(academicYears)
    .where(
      and(
        eq(academicYears.id, input.academicYearId),
        eq(academicYears.organization_id, organizationId),
      ),
    )
    .limit(1);
  if (!year) return null;

  const [term] = await db
    .select({ id: terms.id })
    .from(terms)
    .innerJoin(academicYears, eq(terms.academic_year_id, academicYears.id))
    .where(
      and(
        eq(terms.id, input.termId),
        eq(terms.academic_year_id, input.academicYearId),
        eq(academicYears.organization_id, organizationId),
      ),
    )
    .limit(1);
  if (!term) return null;

  const [result] = await db
    .select({ value: count() })
    .from(invoices)
    .where(eq(invoices.organization_id, organizationId));
  const prefix = `INV-${new Date().getFullYear()}-`;
  let invoiceNumber = `${prefix}${String(Number(result.value) + 1).padStart(5, "0")}`;

  // Guard against concurrent invoice creation in the same organization.
  for (let attempt = 0; attempt < 5; attempt++) {
    const [existing] = await db
      .select({ id: invoices.id })
      .from(invoices)
      .where(
        and(
          eq(invoices.organization_id, organizationId),
          eq(invoices.invoice_number, invoiceNumber),
        ),
      )
      .limit(1);
    if (!existing) break;
    invoiceNumber = `${prefix}${String(Number(result.value) + attempt + 2).padStart(5, "0")}`;
  }

  const [created] = await db
    .insert(invoices)
    .values({
      organization_id: organizationId,
      student_id: input.studentId,
      invoice_number: invoiceNumber,
      academic_year_id: input.academicYearId,
      term_id: input.termId,
      total_amount: input.amount,
      due_date: new Date(input.dueDate),
    })
    .returning();

  return created;
}

export interface PaymentDetails {
  id: string;
  receipt_number: string | null;
  amount: string;
  payment_method: string;
  transaction_reference: string | null;
  received_at: Date;
  invoice_id: string;
  invoice_number: string;
  student_id: string;
  student_name: string;
  admission_number: string;
}

export async function getPayments(
  organizationId: string,
  filters: { studentId?: string } = {},
): Promise<PaymentDetails[]> {
  const conditions = [eq(payments.organization_id, organizationId)];
  if (filters.studentId) {
    conditions.push(eq(payments.student_id, filters.studentId));
  }

  return db
    .select({
      id: payments.id,
      receipt_number: payments.receipt_number,
      amount: payments.amount,
      payment_method: payments.payment_method,
      transaction_reference: payments.transaction_reference,
      received_at: payments.received_at,
      invoice_id: payments.invoice_id,
      invoice_number: invoices.invoice_number,
      student_id: payments.student_id,
      student_name: studentName,
      admission_number: students.admission_number,
    })
    .from(payments)
    .innerJoin(invoices, eq(payments.invoice_id, invoices.id))
    .innerJoin(students, eq(payments.student_id, students.id))
    .leftJoin(users, eq(students.user_id, users.id))
    .where(and(...conditions))
    .orderBy(desc(payments.received_at));
}

export interface RecordPaymentInput {
  invoiceId: string;
  amount: string;
  method: string;
  reference?: string;
  receivedBy?: string;
}

export async function recordPayment(
  organizationId: string,
  input: RecordPaymentInput,
) {
  const [invoice] = await db
    .select({
      id: invoices.id,
      student_id: invoices.student_id,
      total_amount: invoices.total_amount,
      amount_paid: invoices.amount_paid,
    })
    .from(invoices)
    .where(
      and(
        eq(invoices.id, input.invoiceId),
        eq(invoices.organization_id, organizationId),
      ),
    )
    .limit(1);
  if (!invoice) return { success: false as const, error: "Invoice not found" };

  const amount = Number(input.amount);
  const balance = Number(invoice.total_amount) - Number(invoice.amount_paid);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { success: false as const, error: "Enter a valid amount" };
  }
  if (amount > balance + 0.001) {
    return { success: false as const, error: `Amount exceeds balance (${balance.toFixed(2)})` };
  }

  const receiptNumber = `RCP-${Date.now().toString().slice(-8)}`;
  const [created] = await db
    .insert(payments)
    .values({
      organization_id: organizationId,
      invoice_id: invoice.id,
      student_id: invoice.student_id,
      amount: input.amount,
      payment_method: input.method,
      transaction_reference: input.reference?.trim() || null,
      received_by: input.receivedBy ?? null,
      receipt_number: receiptNumber,
    })
    .returning({ id: payments.id, receipt_number: payments.receipt_number });

  const newPaid = Number(invoice.amount_paid) + amount;
  const status = newPaid >= Number(invoice.total_amount) - 0.001 ? "paid" : "partial";

  await db
    .update(invoices)
    .set({ amount_paid: newPaid.toFixed(2), status: status as any })
    .where(eq(invoices.id, invoice.id));

  return { success: true as const, data: created };
}

export interface ReceiptDetails {
  id: string;
  receipt_number: string | null;
  amount: string;
  payment_method: string;
  transaction_reference: string | null;
  received_at: Date;
  invoice_number: string;
  invoice_total: string;
  student_name: string;
  admission_number: string;
  class_name: string | null;
  school_name: string;
}

export async function getPaymentReceipt(
  organizationId: string,
  paymentId: string,
): Promise<ReceiptDetails | null> {
  const [receipt] = await db
    .select({
      id: payments.id,
      receipt_number: payments.receipt_number,
      amount: payments.amount,
      payment_method: payments.payment_method,
      transaction_reference: payments.transaction_reference,
      received_at: payments.received_at,
      invoice_number: invoices.invoice_number,
      invoice_total: invoices.total_amount,
      student_name: studentName,
      admission_number: students.admission_number,
      class_name: schoolClasses.name,
      school_name: organizations.name,
    })
    .from(payments)
    .innerJoin(invoices, eq(payments.invoice_id, invoices.id))
    .innerJoin(students, eq(payments.student_id, students.id))
    .leftJoin(users, eq(students.user_id, users.id))
    .leftJoin(streams, eq(students.stream_id, streams.id))
    .leftJoin(schoolClasses, eq(streams.class_id, schoolClasses.id))
    .innerJoin(organizations, eq(payments.organization_id, organizations.id))
    .where(
      and(
        eq(payments.id, paymentId),
        eq(payments.organization_id, organizationId),
      ),
    )
    .limit(1);

  return receipt ?? null;
}

export async function getFinanceSummary(organizationId: string) {
  const [result] = await db
    .select({
      totalBilled: sql<string>`coalesce(sum(${invoices.total_amount}), 0)::text`,
      totalPaid: sql<string>`coalesce(sum(${invoices.amount_paid}), 0)::text`,
      invoiceCount: sql<number>`count(*)::int`,
      overdueCount: sql<number>`count(*) filter (where ${invoices.status} in ('pending', 'partial') and ${invoices.due_date} < now())::int`,
    })
    .from(invoices)
    .where(eq(invoices.organization_id, organizationId));

  const [paymentResult] = await db
    .select({
      paymentCount: sql<number>`count(*)::int`,
      collectedToday: sql<string>`coalesce(sum(${payments.amount}) filter (where ${payments.received_at} >= current_date), 0)::text`,
    })
    .from(payments)
    .where(eq(payments.organization_id, organizationId));

  return {
    totalBilled: Number(result?.totalBilled ?? 0),
    totalPaid: Number(result?.totalPaid ?? 0),
    outstanding: Number(result?.totalBilled ?? 0) - Number(result?.totalPaid ?? 0),
    invoiceCount: result?.invoiceCount ?? 0,
    overdueCount: result?.overdueCount ?? 0,
    paymentCount: paymentResult?.paymentCount ?? 0,
    collectedToday: Number(paymentResult?.collectedToday ?? 0),
  };
}
