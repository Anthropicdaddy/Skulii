import { eq, ilike, and, desc, asc, count } from "drizzle-orm";
import { db } from "../client";
import {
  teachers,
  users,
  subjects,
  teacherSubjects,
  type NewTeacher,
  type Teacher,
} from "../schema";
import { z } from "zod";

// ============================================================================
// Validation schemas
// ============================================================================

export const createTeacherSchema = z.object({
  staff_number: z.string().min(1, "Staff number is required"),
  qualification: z.string().optional().nullable(),
  hire_date: z.string().datetime().optional().nullable(),
  is_active: z.boolean().default(true),
  subject_ids: z.array(z.string().uuid()).default([]),
});

export const updateTeacherSchema = createTeacherSchema.partial();

export type CreateTeacherInput = z.infer<typeof createTeacherSchema>;
export type UpdateTeacherInput = z.infer<typeof updateTeacherSchema>;

// ============================================================================
// Types
// ============================================================================

export interface TeacherWithRelations extends Teacher {
  user?: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
  } | null;
  subjects?: Array<{ id: string; code: string; name: string }>;
}

// ============================================================================
// Repository
// ============================================================================

export async function createTeacher(
  organizationId: string,
  input: CreateTeacherInput,
) {
  const validated = createTeacherSchema.parse(input);

  const [teacher] = await db
    .insert(teachers)
    .values({
      ...validated,
      organization_id: organizationId,
      hire_date: validated.hire_date
        ? new Date(validated.hire_date)
        : null,
    })
    .returning();

  // Assign subjects
  if (validated.subject_ids.length > 0) {
    await db.insert(teacherSubjects).values(
      validated.subject_ids.map((subjectId) => ({
        teacher_id: teacher.id,
        subject_id: subjectId,
      })),
    );
  }

  return teacher;
}

export interface GetTeachersOptions {
  organizationId: string;
  search?: string;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
  sortBy?: "staff_number" | "created_at";
  sortOrder?: "asc" | "desc";
}

export async function getTeachers(options: GetTeachersOptions) {
  const {
    organizationId,
    search,
    isActive = true,
    page = 1,
    pageSize = 20,
    sortBy = "created_at",
    sortOrder = "desc",
  } = options;

  const offset = (page - 1) * pageSize;

  const conditions: Array<Parameters<typeof and>[0]> = [
    eq(teachers.organization_id, organizationId),
  ];

  if (isActive !== undefined) {
    conditions.push(eq(teachers.is_active, isActive));
  }

  if (search) {
    conditions.push(ilike(teachers.staff_number, `%${search}%`));
  }

  const baseQuery = db
    .select({
      id: teachers.id,
      user_id: teachers.user_id,
      organization_id: teachers.organization_id,
      staff_number: teachers.staff_number,
      qualification: teachers.qualification,
      hire_date: teachers.hire_date,
      is_active: teachers.is_active,
      created_at: teachers.created_at,
      user_email: users.email,
      user_first_name: users.first_name,
      user_last_name: users.last_name,
    })
    .from(teachers)
    .leftJoin(users, eq(teachers.user_id, users.id))
    .where(and(...conditions));

  const dataQuery = sortBy === "staff_number"
    ? sortOrder === "asc"
      ? baseQuery.orderBy(asc(teachers.staff_number))
      : baseQuery.orderBy(desc(teachers.staff_number))
    : sortOrder === "asc"
      ? baseQuery.orderBy(asc(teachers.created_at))
      : baseQuery.orderBy(desc(teachers.created_at));

  const [data, totalResult] = await Promise.all([
    dataQuery.limit(pageSize).offset(offset),
    db
      .select({ count: count() })
      .from(teachers)
      .leftJoin(users, eq(teachers.user_id, users.id))
      .where(and(...conditions)),
  ]);

  const total = Number(totalResult[0]?.count ?? 0);

  return {
    data: data as unknown as TeacherWithRelations[],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getTeacherById(
  organizationId: string,
  teacherId: string,
) {
  const [teacher] = await db
    .select({
      id: teachers.id,
      user_id: teachers.user_id,
      organization_id: teachers.organization_id,
      staff_number: teachers.staff_number,
      qualification: teachers.qualification,
      hire_date: teachers.hire_date,
      is_active: teachers.is_active,
      created_at: teachers.created_at,
      user_email: users.email,
      user_first_name: users.first_name,
      user_last_name: users.last_name,
    })
    .from(teachers)
    .leftJoin(users, eq(teachers.user_id, users.id))
    .where(
      and(
        eq(teachers.id, teacherId),
        eq(teachers.organization_id, organizationId),
      ),
    );

  if (!teacher) return null;

  const teacherSubjectsList = await db
    .select({
      id: subjects.id,
      code: subjects.code,
      name: subjects.name,
    })
    .from(teacherSubjects)
    .innerJoin(subjects, eq(teacherSubjects.subject_id, subjects.id))
    .where(eq(teacherSubjects.teacher_id, teacherId));

  return {
    ...teacher,
    subjects: teacherSubjectsList,
  } as TeacherWithRelations;
}

export async function getTeacherByStaffNumber(
  organizationId: string,
  staffNumber: string,
) {
  const [teacher] = await db
    .select()
    .from(teachers)
    .where(
      and(
        eq(teachers.staff_number, staffNumber),
        eq(teachers.organization_id, organizationId),
      ),
    );

  return teacher ?? null;
}

export async function updateTeacher(
  organizationId: string,
  teacherId: string,
  input: UpdateTeacherInput,
) {
  const validated = updateTeacherSchema.parse(input);

  const setValues: Record<string, unknown> = { ...validated };

  delete setValues.subject_ids;

  if (validated.hire_date !== undefined) {
    setValues.hire_date = validated.hire_date
      ? new Date(validated.hire_date)
      : null;
  }

  const [teacher] = await db
    .update(teachers)
    .set(setValues)
    .where(
      and(
        eq(teachers.id, teacherId),
        eq(teachers.organization_id, organizationId),
      ),
    )
    .returning();

  // Update subject assignments if provided
  if (validated.subject_ids !== undefined) {
    await db
      .delete(teacherSubjects)
      .where(eq(teacherSubjects.teacher_id, teacherId));

    if (validated.subject_ids.length > 0) {
      await db.insert(teacherSubjects).values(
        validated.subject_ids.map((subjectId) => ({
          teacher_id: teacherId,
          subject_id: subjectId,
        })),
      );
    }
  }

  return teacher ?? null;
}

export async function deleteTeacher(
  organizationId: string,
  teacherId: string,
) {
  const [teacher] = await db
    .update(teachers)
    .set({ is_active: false })
    .where(
      and(
        eq(teachers.id, teacherId),
        eq(teachers.organization_id, organizationId),
      ),
    )
    .returning();

  return teacher ?? null;
}

export async function getSubjectsForOrganization(organizationId: string) {
  return db
    .select({
      id: subjects.id,
      code: subjects.code,
      name: subjects.name,
    })
    .from(subjects)
    .where(eq(subjects.organization_id, organizationId));
}
