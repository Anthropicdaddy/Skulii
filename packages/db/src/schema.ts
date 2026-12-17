import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  pgEnum,
  serial,
  decimal,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ============================================================================
// Enums
// ============================================================================

export const userRoleEnum = pgEnum("user_role", [
  "super_admin",
  "school_admin",
  "teacher",
  "student",
  "parent",
]);

export const attendanceStatusEnum = pgEnum("attendance_status", [
  "present",
  "absent",
  "late",
  "excused",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "paid",
  "partial",
  "overdue",
  "refunded",
]);

// ============================================================================
// Organizations (Schools) - multi-tenancy root
// ============================================================================

export const organizations = pgTable(
  "organizations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    code: text("code").notNull().unique(), // short school code
    email: text("email"),
    phone: text("phone"),
    address: text("address"),
    city: text("city"),
    country: text("country").default("Kenya"),
    website: text("website"),
    logo_url: text("logo_url"),
    subscription_plan: text("subscription_plan").default("free"),
    is_active: boolean("is_active").default(true).notNull(),
    created_at: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    codeIdx: uniqueIndex("org_code_idx").on(table.code),
  }),
);

// ============================================================================
// Users (Clerk-linked)
// ============================================================================

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerk_user_id: text("clerk_user_id").notNull().unique(),
    email: text("email").notNull(),
    first_name: text("first_name").notNull(),
    last_name: text("last_name").notNull(),
    role: userRoleEnum("role").notNull(),
    organization_id: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    phone: text("phone"),
    avatar_url: text("avatar_url"),
    email_verified: boolean("email_verified").default(false).notNull(),
    created_at: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    clerkIdx: uniqueIndex("users_clerk_user_id_idx").on(table.clerk_user_id),
    orgIdx: index("users_org_idx").on(table.organization_id),
  }),
);

// ============================================================================
// Academic Years & Terms
// ============================================================================

export const academicYears = pgTable(
  "academic_years",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organization_id: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(), // e.g. "2026"
    start_date: timestamp("start_date", { withTimezone: true }).notNull(),
    end_date: timestamp("end_date", { withTimezone: true }).notNull(),
    is_current: boolean("is_current").default(false).notNull(),
    created_at: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    orgIdx: index("academic_years_org_idx").on(table.organization_id),
  }),
);

export const terms = pgTable(
  "terms",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    academic_year_id: uuid("academic_year_id")
      .notNull()
      .references(() => academicYears.id, { onDelete: "cascade" }),
    name: text("name").notNull(), // e.g. "Term 1"
    start_date: timestamp("start_date", { withTimezone: true }).notNull(),
    end_date: timestamp("end_date", { withTimezone: true }).notNull(),
    is_current: boolean("is_current").default(false).notNull(),
  },
  (table) => ({
    yearIdx: index("terms_year_idx").on(table.academic_year_id),
  }),
);

// ============================================================================
// Classes & Streams
// ============================================================================

export const schoolClasses = pgTable(
  "school_classes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organization_id: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(), // e.g. "Grade 3", "Form 2"
    level: integer("level").notNull(), // 1-12
    created_at: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    orgIdx: index("classes_org_idx").on(table.organization_id),
  }),
);

export const streams = pgTable(
  "streams",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    class_id: uuid("class_id")
      .notNull()
      .references(() => schoolClasses.id, { onDelete: "cascade" }),
    name: text("name").notNull(), // e.g. "A", "B", "North"
    class_teacher_id: uuid("class_teacher_id").references(() => teachers.id),
  },
  (table) => ({
    classIdx: index("streams_class_idx").on(table.class_id),
  }),
);

// ============================================================================
// Students
// ============================================================================

export const students = pgTable(
  "students",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    user_id: uuid("user_id").unique().references(() => users.id, {
      onDelete: "set null",
    }),
    organization_id: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    admission_number: text("admission_number").notNull(),
    stream_id: uuid("stream_id").references(() => streams.id),
    date_of_birth: timestamp("date_of_birth", { withTimezone: true }),
    gender: text("gender"),
    guardian_name: text("guardian_name"),
    guardian_phone: text("guardian_phone"),
    guardian_email: text("guardian_email"),
    address: text("address"),
    enrollment_date: timestamp("enrollment_date", { withTimezone: true })
      .defaultNow()
      .notNull(),
    is_active: boolean("is_active").default(true).notNull(),
    created_at: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    admissionIdx: uniqueIndex("students_admission_idx").on(
      table.organization_id,
      table.admission_number,
    ),
    orgIdx: index("students_org_idx").on(table.organization_id),
    streamIdx: index("students_stream_idx").on(table.stream_id),
  }),
);

// ============================================================================
// Teachers
// ============================================================================

export const teachers = pgTable(
  "teachers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    user_id: uuid("user_id").unique().references(() => users.id, {
      onDelete: "set null",
    }),
    organization_id: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    staff_number: text("staff_number").notNull(),
    qualification: text("qualification"),
    hire_date: timestamp("hire_date", { withTimezone: true }),
    is_active: boolean("is_active").default(true).notNull(),
    created_at: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    staffIdx: uniqueIndex("teachers_staff_idx").on(
      table.organization_id,
      table.staff_number,
    ),
    orgIdx: index("teachers_org_idx").on(table.organization_id),
  }),
);

// ============================================================================
// Subjects
// ============================================================================

export const subjects = pgTable(
  "subjects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organization_id: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    code: text("code").notNull(), // e.g. "MAT101"
    name: text("name").notNull(), // e.g. "Mathematics"
    description: text("description"),
    created_at: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    codeIdx: uniqueIndex("subjects_code_idx").on(
      table.organization_id,
      table.code,
    ),
    orgIdx: index("subjects_org_idx").on(table.organization_id),
  }),
);

// Teacher-Subject assignment (many-to-many)
export const teacherSubjects = pgTable(
  "teacher_subjects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    teacher_id: uuid("teacher_id")
      .notNull()
      .references(() => teachers.id, { onDelete: "cascade" }),
    subject_id: uuid("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
  },
  (table) => ({
    teacherIdx: index("teacher_subjects_teacher_idx").on(table.teacher_id),
    subjectIdx: index("teacher_subjects_subject_idx").on(table.subject_id),
  }),
);

// ============================================================================
// Attendance
// ============================================================================

export const attendances = pgTable(
  "attendances",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organization_id: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    student_id: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    class_id: uuid("class_id")
      .notNull()
      .references(() => schoolClasses.id, { onDelete: "cascade" }),
    date: timestamp("date", { withTimezone: true }).notNull(),
    status: attendanceStatusEnum("status").notNull(),
    marked_by: uuid("marked_by").references(() => users.id),
    notes: text("notes"),
    created_at: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    studentIdx: index("attendances_student_idx").on(table.student_id),
    classIdx: index("attendances_class_idx").on(table.class_id),
    dateIdx: index("attendances_date_idx").on(table.date),
    orgIdx: index("attendances_org_idx").on(table.organization_id),
  }),
);

// ============================================================================
// Exams & Results
// ============================================================================

export const exams = pgTable(
  "exams",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organization_id: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    academic_year_id: uuid("academic_year_id")
      .notNull()
      .references(() => academicYears.id),
    term_id: uuid("term_id")
      .notNull()
      .references(() => terms.id),
    name: text("name").notNull(), // e.g. "Mid Term", "End Term"
    subject_id: uuid("subject_id")
      .notNull()
      .references(() => subjects.id),
    class_id: uuid("class_id")
      .notNull()
      .references(() => schoolClasses.id),
    max_marks: decimal("max_marks", { precision: 5, scale: 2 }).notNull(),
    exam_date: timestamp("exam_date", { withTimezone: true }).notNull(),
    created_at: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    orgIdx: index("exams_org_idx").on(table.organization_id),
    classIdx: index("exams_class_idx").on(table.class_id),
    subjectIdx: index("exams_subject_idx").on(table.subject_id),
  }),
);

export const examResults = pgTable(
  "exam_results",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    exam_id: uuid("exam_id")
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    student_id: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    marks_obtained: decimal("marks_obtained", { precision: 5, scale: 2 }).notNull(),
    graded_by: uuid("graded_by").references(() => users.id),
    graded_at: timestamp("graded_at", { withTimezone: true }),
    remarks: text("remarks"),
    created_at: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    examIdx: index("exam_results_exam_idx").on(table.exam_id),
    studentIdx: index("exam_results_student_idx").on(table.student_id),
    examStudentIdx: uniqueIndex("exam_results_exam_student_idx").on(
      table.exam_id,
      table.student_id,
    ),
  }),
);

// ============================================================================
// Fees & Finance (Phase 6 - built last)
// ============================================================================

export const feeStructures = pgTable(
  "fee_structures",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organization_id: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    class_id: uuid("class_id")
      .notNull()
      .references(() => schoolClasses.id),
    academic_year_id: uuid("academic_year_id")
      .notNull()
      .references(() => academicYears.id),
    term_id: uuid("term_id")
      .notNull()
      .references(() => terms.id),
    name: text("name").notNull(), // e.g. "Tuition Fee", "Transport Fee"
    amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
    due_date: timestamp("due_date", { withTimezone: true }),
    is_active: boolean("is_active").default(true).notNull(),
    created_at: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    classIdx: index("fee_structures_class_idx").on(table.class_id),
  }),
);

export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organization_id: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    student_id: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    invoice_number: text("invoice_number").notNull(),
    academic_year_id: uuid("academic_year_id")
      .notNull()
      .references(() => academicYears.id),
    term_id: uuid("term_id")
      .notNull()
      .references(() => terms.id),
    total_amount: decimal("total_amount", { precision: 12, scale: 2 }).notNull(),
    amount_paid: decimal("amount_paid", { precision: 12, scale: 2 })
      .default("0")
      .notNull(),
    status: paymentStatusEnum("status").default("pending").notNull(),
    due_date: timestamp("due_date", { withTimezone: true }).notNull(),
    issued_at: timestamp("issued_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    invoiceNumberIdx: uniqueIndex("invoices_number_idx").on(
      table.organization_id,
      table.invoice_number,
    ),
    studentIdx: index("invoices_student_idx").on(table.student_id),
  }),
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organization_id: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    invoice_id: uuid("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "cascade" }),
    student_id: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
    payment_method: text("payment_method").notNull(), // cash, mpesa, bank, etc.
    transaction_reference: text("transaction_reference"),
    received_by: uuid("received_by").references(() => users.id),
    received_at: timestamp("received_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    receipt_number: text("receipt_number"),
  },
  (table) => ({
    invoiceIdx: index("payments_invoice_idx").on(table.invoice_id),
    studentIdx: index("payments_student_idx").on(table.student_id),
  }),
);

// ============================================================================
// Timetable
// ============================================================================

export const timetableEntries = pgTable(
  "timetable_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organization_id: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    class_id: uuid("class_id")
      .notNull()
      .references(() => schoolClasses.id, { onDelete: "cascade" }),
    stream_id: uuid("stream_id").references(() => streams.id),
    subject_id: uuid("subject_id")
      .notNull()
      .references(() => subjects.id),
    teacher_id: uuid("teacher_id")
      .notNull()
      .references(() => teachers.id, { onDelete: "cascade" }),
    day_of_week: integer("day_of_week").notNull(), // 1=Monday ... 7=Sunday
    period: integer("period").notNull(), // 1-8
    start_time: text("start_time").notNull(), // "08:00"
    end_time: text("end_time").notNull(), // "08:45"
    room: text("room"),
    academic_year_id: uuid("academic_year_id")
      .notNull()
      .references(() => academicYears.id),
    term_id: uuid("term_id")
      .notNull()
      .references(() => terms.id),
  },
  (table) => ({
    classIdx: index("timetable_class_idx").on(table.class_id),
    teacherIdx: index("timetable_teacher_idx").on(table.teacher_id),
  }),
);

// ============================================================================
// Relations (defined after all tables to avoid circular initialization)
// ============================================================================

export const organizationRelations = relations(organizations, ({ many }) => ({
  users: many(users),
  academicYears: many(academicYears),
  classes: many(schoolClasses),
  students: many(students),
  teachers: many(teachers),
  subjects: many(subjects),
}));

export const userRelations = relations(users, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [users.organization_id],
    references: [organizations.id],
  }),
  studentProfile: one(students, { fields: [users.id], references: [students.user_id] }),
  teacherProfile: one(teachers, { fields: [users.id], references: [teachers.user_id] }),
  attendances: many(attendances),
  examResults: many(examResults),
  payments: many(payments),
}));

export const studentRelations = relations(students, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [students.organization_id],
    references: [organizations.id],
  }),
  user: one(users, { fields: [students.user_id], references: [users.id] }),
  stream: one(streams, { fields: [students.stream_id], references: [streams.id] }),
  attendances: many(attendances),
  examResults: many(examResults),
  payments: many(payments),
}));

export const teacherRelations = relations(teachers, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [teachers.organization_id],
    references: [organizations.id],
  }),
  user: one(users, { fields: [teachers.user_id], references: [users.id] }),
  subjects: many(teacherSubjects),
  attendances: many(attendances),
  examResults: many(examResults),
}));

// ============================================================================
// Zod schemas
// ============================================================================

export const insertOrganizationSchema = createInsertSchema(organizations);
export const insertUserSchema = createInsertSchema(users);
export const insertStudentSchema = createInsertSchema(students);
export const insertTeacherSchema = createInsertSchema(teachers);
export const insertSubjectSchema = createInsertSchema(subjects);
export const insertClassSchema = createInsertSchema(schoolClasses);
export const insertStreamSchema = createInsertSchema(streams);
export const insertAttendanceSchema = createInsertSchema(attendances);
export const insertExamSchema = createInsertSchema(exams);
export const insertExamResultSchema = createInsertSchema(examResults);
export const insertFeeStructureSchema = createInsertSchema(feeStructures);
export const insertInvoiceSchema = createInsertSchema(invoices);
export const insertPaymentSchema = createInsertSchema(payments);
export const insertTimetableEntrySchema = createInsertSchema(timetableEntries);

// ============================================================================
// Types
// ============================================================================

export type Organization = typeof organizations.$inferSelect;
export type NewOrganization = typeof organizations.$inferInsert;
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Student = typeof students.$inferSelect;
export type NewStudent = typeof students.$inferInsert;
export type Teacher = typeof teachers.$inferSelect;
export type NewTeacher = typeof teachers.$inferInsert;
export type Subject = typeof subjects.$inferSelect;
export type NewSubject = typeof subjects.$inferInsert;
export type SchoolClass = typeof schoolClasses.$inferSelect;
export type NewSchoolClass = typeof schoolClasses.$inferInsert;
export type Stream = typeof streams.$inferSelect;
export type NewStream = typeof streams.$inferInsert;
export type Attendance = typeof attendances.$inferSelect;
export type NewAttendance = typeof attendances.$inferInsert;
export type Exam = typeof exams.$inferSelect;
export type NewExam = typeof exams.$inferInsert;
export type ExamResult = typeof examResults.$inferSelect;
export type NewExamResult = typeof examResults.$inferInsert;
export type FeeStructure = typeof feeStructures.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type TimetableEntry = typeof timetableEntries.$inferSelect;
