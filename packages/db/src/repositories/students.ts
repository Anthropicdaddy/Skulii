import { eq, ilike, and, desc, asc, count, sql } from "drizzle-orm";
import { db } from "../client";
import {
  students,
  streams,
  schoolClasses,
  users,
  type NewStudent,
  type Student,
} from "../schema";
import { z } from "zod";

// ============================================================================
// Validation schemas
// ============================================================================

export const createStudentSchema = z.object({
  admission_number: z.string().min(1, "Admission number is required"),
  stream_id: z.string().uuid("Invalid stream").optional().nullable(),
  date_of_birth: z.string().datetime().optional().nullable(),
  gender: z.enum(["male", "female", "other"]).optional().nullable(),
  guardian_name: z.string().min(1, "Guardian name is required"),
  guardian_phone: z.string().min(1, "Guardian phone is required"),
  guardian_email: z.string().email("Invalid email").optional().nullable(),
  address: z.string().optional().nullable(),
  enrollment_date: z.string().datetime().optional().nullable(),
  is_active: z.boolean().default(true),
});

export const updateStudentSchema = createStudentSchema.partial();

export type CreateStudentInput = z.infer<typeof createStudentSchema>;
export type UpdateStudentInput = z.infer<typeof updateStudentSchema>;

// ============================================================================
// Types
// ============================================================================

export interface StudentWithRelations extends Student {
  stream?: {
    id: string;
    name: string;
    class?: {
      id: string;
      name: string;
    };
  } | null;
  user?: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
  } | null;
}

// ============================================================================
// Repository
// ============================================================================

export async function createStudent(
  organizationId: string,
  input: CreateStudentInput,
) {
  const validated = createStudentSchema.parse(input);

  const [student] = await db
    .insert(students)
    .values({
      ...validated,
      organization_id: organizationId,
      stream_id: validated.stream_id ?? null,
      date_of_birth: validated.date_of_birth
        ? new Date(validated.date_of_birth)
        : null,
      enrollment_date: validated.enrollment_date
        ? new Date(validated.enrollment_date)
        : new Date(),
    })
    .returning();

  return student;
}

export interface GetStudentsOptions {
  organizationId: string;
  search?: string;
  streamId?: string;
  classId?: string;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
  sortBy?: "admission_number" | "created_at";
  sortOrder?: "asc" | "desc";
}

export async function getStudents(options: GetStudentsOptions) {
  const {
    organizationId,
    search,
    streamId,
    classId,
    isActive = true,
    page = 1,
    pageSize = 20,
    sortBy = "created_at",
    sortOrder = "desc",
  } = options;

  const offset = (page - 1) * pageSize;

  const conditions: Array<Parameters<typeof and>[0]> = [
    eq(students.organization_id, organizationId),
  ];

  if (isActive !== undefined) {
    conditions.push(eq(students.is_active, isActive));
  }

  if (streamId) {
    conditions.push(eq(students.stream_id, streamId));
  }

  if (search) {
    conditions.push(ilike(students.admission_number, `%${search}%`));
  }

  const baseQuery = db
    .select({
      id: students.id,
      user_id: students.user_id,
      organization_id: students.organization_id,
      admission_number: students.admission_number,
      stream_id: students.stream_id,
      date_of_birth: students.date_of_birth,
      gender: students.gender,
      guardian_name: students.guardian_name,
      guardian_phone: students.guardian_phone,
      guardian_email: students.guardian_email,
      address: students.address,
      enrollment_date: students.enrollment_date,
      is_active: students.is_active,
      created_at: students.created_at,
      stream_name: streams.name,
      class_name: schoolClasses.name,
    })
    .from(students)
    .leftJoin(streams, eq(students.stream_id, streams.id))
    .leftJoin(schoolClasses, eq(streams.class_id, schoolClasses.id))
    .where(and(...conditions));

  const dataQuery = sortBy === "admission_number"
    ? sortOrder === "asc"
      ? baseQuery.orderBy(asc(students.admission_number))
      : baseQuery.orderBy(desc(students.admission_number))
    : sortOrder === "asc"
      ? baseQuery.orderBy(asc(students.created_at))
      : baseQuery.orderBy(desc(students.created_at));

  const [data, totalResult] = await Promise.all([
    dataQuery.limit(pageSize).offset(offset),
    db
      .select({ count: count() })
      .from(students)
      .leftJoin(streams, eq(students.stream_id, streams.id))
      .leftJoin(schoolClasses, eq(streams.class_id, schoolClasses.id))
      .where(and(...conditions)),
  ]);

  const total = Number(totalResult[0]?.count ?? 0);

  return {
    data: data as unknown as StudentWithRelations[],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getStudentById(
  organizationId: string,
  studentId: string,
) {
  const [student] = await db
    .select({
      id: students.id,
      user_id: students.user_id,
      organization_id: students.organization_id,
      admission_number: students.admission_number,
      stream_id: students.stream_id,
      date_of_birth: students.date_of_birth,
      gender: students.gender,
      guardian_name: students.guardian_name,
      guardian_phone: students.guardian_phone,
      guardian_email: students.guardian_email,
      address: students.address,
      enrollment_date: students.enrollment_date,
      is_active: students.is_active,
      created_at: students.created_at,
      stream_name: streams.name,
      class_name: schoolClasses.name,
      class_id: schoolClasses.id,
      user_email: users.email,
      user_first_name: users.first_name,
      user_last_name: users.last_name,
    })
    .from(students)
    .leftJoin(streams, eq(students.stream_id, streams.id))
    .leftJoin(schoolClasses, eq(streams.class_id, schoolClasses.id))
    .leftJoin(users, eq(students.user_id, users.id))
    .where(
      and(
        eq(students.id, studentId),
        eq(students.organization_id, organizationId),
      ),
    );

  return student ?? null;
}

export async function getStudentByAdmissionNumber(
  organizationId: string,
  admissionNumber: string,
) {
  const [student] = await db
    .select()
    .from(students)
    .where(
      and(
        eq(students.admission_number, admissionNumber),
        eq(students.organization_id, organizationId),
      ),
    );

  return student ?? null;
}

export async function updateStudent(
  organizationId: string,
  studentId: string,
  input: UpdateStudentInput,
) {
  const validated = updateStudentSchema.parse(input);

  const setValues: Record<string, unknown> = { ...validated };

  if (validated.stream_id !== undefined) {
    setValues.stream_id = validated.stream_id;
  }
  if (validated.date_of_birth !== undefined) {
    setValues.date_of_birth = validated.date_of_birth
      ? new Date(validated.date_of_birth)
      : null;
  }
  if (validated.enrollment_date !== undefined) {
    setValues.enrollment_date = validated.enrollment_date
      ? new Date(validated.enrollment_date)
      : null;
  }

  const [student] = await db
    .update(students)
    .set(setValues)
    .where(
      and(
        eq(students.id, studentId),
        eq(students.organization_id, organizationId),
      ),
    )
    .returning();

  return student ?? null;
}

export async function deleteStudent(
  organizationId: string,
  studentId: string,
) {
  const [student] = await db
    .update(students)
    .set({ is_active: false })
    .where(
      and(
        eq(students.id, studentId),
        eq(students.organization_id, organizationId),
      ),
    )
    .returning();

  return student ?? null;
}

export async function getStreamsForOrganization(organizationId: string) {
  return db
    .select({
      id: streams.id,
      name: streams.name,
      class_id: streams.class_id,
      class_name: schoolClasses.name,
    })
    .from(streams)
    .innerJoin(schoolClasses, eq(streams.class_id, schoolClasses.id))
    .where(eq(schoolClasses.organization_id, organizationId));
}

export async function getClassesForOrganization(organizationId: string) {
  return db
    .select({
      id: schoolClasses.id,
      name: schoolClasses.name,
      level: schoolClasses.level,
    })
    .from(schoolClasses)
    .where(eq(schoolClasses.organization_id, organizationId));
}
