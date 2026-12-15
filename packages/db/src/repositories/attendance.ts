import { eq, and, gte, lte, count, sql, desc } from "drizzle-orm";
import { db } from "../client";
import {
  attendances,
  students,
  streams,
  schoolClasses,
  users,
  type Attendance,
  type NewAttendance,
} from "../schema";
import { z } from "zod";

// ============================================================================
// Validation schemas
// ============================================================================

export const markAttendanceSchema = z.object({
  student_id: z.string().uuid("Invalid student"),
  class_id: z.string().uuid("Invalid class"),
  date: z.string().datetime(),
  status: z.enum(["present", "absent", "late", "excused"]),
  notes: z.string().optional().nullable(),
});

export const bulkMarkAttendanceSchema = z.object({
  class_id: z.string().uuid("Invalid class"),
  date: z.string().datetime(),
  records: z.array(
    z.object({
      student_id: z.string().uuid("Invalid student"),
      status: z.enum(["present", "absent", "late", "excused"]),
      notes: z.string().optional().nullable(),
    }),
  ),
});

export type MarkAttendanceInput = z.infer<typeof markAttendanceSchema>;
export type BulkMarkAttendanceInput = z.infer<typeof bulkMarkAttendanceSchema>;

// ============================================================================
// Types
// ============================================================================

export interface AttendanceWithStudent extends Attendance {
  student?: {
    id: string;
    admission_number: string;
    stream_id: string | null;
    stream_name: string | null;
    class_name: string | null;
    guardian_name: string | null;
    guardian_phone: string | null;
  } | null;
  marked_by_user?: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
  } | null;
}

export interface GetAttendanceOptions {
  organizationId: string;
  classId?: string;
  streamId?: string;
  studentId?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

// ============================================================================
// Repository
// ============================================================================

export async function markAttendance(
  organizationId: string,
  markedById: string,
  input: MarkAttendanceInput,
) {
  const validated = markAttendanceSchema.parse(input);

  // Verify student belongs to org and class
  const [student] = await db
    .select({
      id: students.id,
      organization_id: students.organization_id,
      stream_id: students.stream_id,
    })
    .from(students)
    .where(
      and(
        eq(students.id, validated.student_id),
        eq(students.organization_id, organizationId),
      ),
    );

  if (!student) {
    throw new Error("Student not found in this organization");
  }

  const [attendance] = await db
    .insert(attendances)
    .values({
      ...validated,
      organization_id: organizationId,
      marked_by: markedById,
      date: new Date(validated.date),
    })
    .onConflictDoUpdate({
      target: [attendances.student_id, attendances.date],
      set: {
        status: validated.status,
        notes: validated.notes,
        marked_by: markedById,
        updated_at: new Date(),
      },
    })
    .returning();

  return attendance;
}

export async function bulkMarkAttendance(
  organizationId: string,
  markedById: string,
  input: BulkMarkAttendanceInput,
) {
  const validated = bulkMarkAttendanceSchema.parse(input);

  const results = await Promise.all(
    validated.records.map((record) =>
      markAttendance(organizationId, markedById, {
        student_id: record.student_id,
        class_id: validated.class_id,
        date: validated.date,
        status: record.status,
        notes: record.notes,
      }),
    ),
  );

  return results;
}

export async function getAttendance(options: GetAttendanceOptions) {
  const {
    organizationId,
    classId,
    streamId,
    studentId,
    dateFrom,
    dateTo,
    status,
    page = 1,
    pageSize = 50,
  } = options;

  const offset = (page - 1) * pageSize;

  const conditions: Array<Parameters<typeof and>[0]> = [
    eq(attendances.organization_id, organizationId),
  ];

  if (classId) {
    conditions.push(eq(attendances.class_id, classId));
  }

  if (studentId) {
    conditions.push(eq(attendances.student_id, studentId));
  }

  if (status) {
    conditions.push(eq(attendances.status, status as any));
  }

  if (dateFrom) {
    conditions.push(gte(attendances.date, new Date(dateFrom)));
  }

  if (dateTo) {
    conditions.push(lte(attendances.date, new Date(dateTo)));
  }

  const baseQuery = db
    .select({
      id: attendances.id,
      student_id: attendances.student_id,
      class_id: attendances.class_id,
      date: attendances.date,
      status: attendances.status,
      notes: attendances.notes,
      marked_by: attendances.marked_by,
      created_at: attendances.created_at,
      admission_number: students.admission_number,
      stream_name: streams.name,
      class_name: schoolClasses.name,
      marked_by_email: users.email,
      marked_by_first_name: users.first_name,
      marked_by_last_name: users.last_name,
    })
    .from(attendances)
    .innerJoin(students, eq(attendances.student_id, students.id))
    .leftJoin(streams, eq(students.stream_id, streams.id))
    .leftJoin(schoolClasses, eq(streams.class_id, schoolClasses.id))
    .leftJoin(users, eq(attendances.marked_by, users.id))
    .where(and(...conditions))
    .orderBy(desc(attendances.date));

  const [data, totalResult] = await Promise.all([
    baseQuery.limit(pageSize).offset(offset),
    db
      .select({ count: count() })
      .from(attendances)
      .innerJoin(students, eq(attendances.student_id, students.id))
      .where(and(...conditions)),
  ]);

  const total = Number(totalResult[0]?.count ?? 0);

  return {
    data: data as unknown as AttendanceWithStudent[],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getAttendanceStats(
  organizationId: string,
  classId?: string,
  dateFrom?: string,
  dateTo?: string,
) {
  const conditions: Array<Parameters<typeof and>[0]> = [
    eq(attendances.organization_id, organizationId),
  ];

  if (classId) {
    conditions.push(eq(attendances.class_id, classId));
  }

  if (dateFrom) {
    conditions.push(gte(attendances.date, new Date(dateFrom)));
  }

  if (dateTo) {
    conditions.push(lte(attendances.date, new Date(dateTo)));
  }

  const [stats] = await db
    .select({
      total: count(),
      present: sql<number>`count(*) FILTER (WHERE ${attendances.status} = 'present')`,
      absent: sql<number>`count(*) FILTER (WHERE ${attendances.status} = 'absent')`,
      late: sql<number>`count(*) FILTER (WHERE ${attendances.status} = 'late')`,
      excused: sql<number>`count(*) FILTER (WHERE ${attendances.status} = 'excused')`,
    })
    .from(attendances)
    .where(and(...conditions));

  return {
    total: Number(stats?.total ?? 0),
    present: Number(stats?.present ?? 0),
    absent: Number(stats?.absent ?? 0),
    late: Number(stats?.late ?? 0),
    excused: Number(stats?.excused ?? 0),
  };
}

export async function getStudentsForAttendance(
  organizationId: string,
  classId: string,
  streamId?: string,
) {
  const conditions: Array<Parameters<typeof and>[0]> = [
    eq(students.organization_id, organizationId),
    eq(students.is_active, true),
  ];

  if (streamId) {
    conditions.push(eq(streams.id, streamId));
  }

  return db
    .select({
      id: students.id,
      admission_number: students.admission_number,
      stream_id: students.stream_id,
      stream_name: streams.name,
      class_id: schoolClasses.id,
      class_name: schoolClasses.name,
      guardian_name: students.guardian_name,
      guardian_phone: students.guardian_phone,
    })
    .from(students)
    .innerJoin(streams, eq(students.stream_id, streams.id))
    .innerJoin(schoolClasses, eq(streams.class_id, schoolClasses.id))
    .where(
      and(
        ...conditions,
        eq(schoolClasses.id, classId),
      ),
    )
    .orderBy(students.admission_number);
}

export async function getExistingAttendance(
  organizationId: string,
  classId: string,
  date: string,
) {
  return db
    .select({
      student_id: attendances.student_id,
      status: attendances.status,
    })
    .from(attendances)
    .where(
      and(
        eq(attendances.organization_id, organizationId),
        eq(attendances.class_id, classId),
        eq(attendances.date, new Date(date)),
      ),
    );
}
