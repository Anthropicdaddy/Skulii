import { db } from "../client";
import {
  exams,
  examResults,
  students,
  users,
  subjects,
  schoolClasses,
  terms,
  academicYears,
  streams,
} from "../schema";
import { eq, and, desc, asc, sql, inArray } from "drizzle-orm";

export interface ExamWithDetails {
  id: string;
  name: string;
  max_marks: string;
  exam_date: Date;
  subject_id: string;
  subject_name: string;
  class_id: string;
  class_name: string;
  term_id: string;
  term_name: string;
  academic_year_id: string;
  academic_year_name: string;
  result_count: number;
}

export interface ExamListOptions {
  classId?: string;
  termId?: string;
  subjectId?: string;
}

export async function getExams(
  organizationId: string,
  options: ExamListOptions = {},
): Promise<ExamWithDetails[]> {
  const conditions = [eq(exams.organization_id, organizationId)];

  if (options.classId) conditions.push(eq(exams.class_id, options.classId));
  if (options.termId) conditions.push(eq(exams.term_id, options.termId));
  if (options.subjectId) conditions.push(eq(exams.subject_id, options.subjectId));

  return db
    .select({
      id: exams.id,
      name: exams.name,
      max_marks: exams.max_marks,
      exam_date: exams.exam_date,
      subject_id: subjects.id,
      subject_name: subjects.name,
      class_id: schoolClasses.id,
      class_name: schoolClasses.name,
      term_id: terms.id,
      term_name: terms.name,
      academic_year_id: academicYears.id,
      academic_year_name: academicYears.name,
      result_count: sql<number>`count(${examResults.id})::int`,
    })
    .from(exams)
    .innerJoin(subjects, eq(exams.subject_id, subjects.id))
    .innerJoin(schoolClasses, eq(exams.class_id, schoolClasses.id))
    .innerJoin(terms, eq(exams.term_id, terms.id))
    .innerJoin(academicYears, eq(exams.academic_year_id, academicYears.id))
    .leftJoin(examResults, eq(examResults.exam_id, exams.id))
    .where(and(...conditions))
    .groupBy(
      exams.id,
      subjects.id,
      schoolClasses.id,
      terms.id,
      academicYears.id,
    )
    .orderBy(desc(exams.exam_date));
}

export async function getExamById(organizationId: string, examId: string) {
  const [exam] = await db
    .select()
    .from(exams)
    .where(
      and(eq(exams.id, examId), eq(exams.organization_id, organizationId)),
    )
    .limit(1);

  return exam ?? null;
}

export interface CreateExamInput {
  name: string;
  academicYearId: string;
  termId: string;
  subjectId: string;
  classId: string;
  maxMarks: string;
  examDate: Date;
}

export async function createExam(
  organizationId: string,
  input: CreateExamInput,
) {
  // Verify all referenced records belong to this organization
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
        eq(academicYears.organization_id, organizationId),
      ),
    )
    .limit(1);

  const [subject] = await db
    .select({ id: subjects.id })
    .from(subjects)
    .where(
      and(
        eq(subjects.id, input.subjectId),
        eq(subjects.organization_id, organizationId),
      ),
    )
    .limit(1);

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

  if (!year || !term || !subject || !cls) return null;

  const [created] = await db
    .insert(exams)
    .values({
      organization_id: organizationId,
      academic_year_id: input.academicYearId,
      term_id: input.termId,
      name: input.name.trim(),
      subject_id: input.subjectId,
      class_id: input.classId,
      max_marks: input.maxMarks,
      exam_date: input.examDate,
    })
    .returning();

  return created;
}

export async function deleteExam(organizationId: string, examId: string) {
  const deleted = await db
    .delete(exams)
    .where(
      and(eq(exams.id, examId), eq(exams.organization_id, organizationId)),
    )
    .returning({ id: exams.id });

  return deleted[0] ?? null;
}

export interface ExamStudent {
  id: string;
  admission_number: string;
  full_name: string | null;
}

export async function getStudentsForExam(
  organizationId: string,
  classId: string,
): Promise<ExamStudent[]> {
  return db
    .select({
      id: students.id,
      admission_number: students.admission_number,
      full_name: sql<string | null>`trim(concat(${users.first_name}, ' ', ${users.last_name}))`,
    })
    .from(students)
    .innerJoin(streams, eq(students.stream_id, streams.id))
    .leftJoin(users, eq(students.user_id, users.id))
    .where(
      and(
        eq(students.organization_id, organizationId),
        eq(streams.class_id, classId),
        eq(students.is_active, true),
      ),
    )
    .orderBy(asc(students.admission_number));
}

export interface ExamResultRow {
  id: string;
  student_id: string;
  admission_number: string;
  full_name: string | null;
  marks_obtained: string;
  remarks: string | null;
}

export async function getExamResults(
  organizationId: string,
  examId: string,
): Promise<ExamResultRow[]> {
  return db
    .select({
      id: examResults.id,
      student_id: examResults.student_id,
      admission_number: students.admission_number,
      full_name: sql<string | null>`trim(concat(${users.first_name}, ' ', ${users.last_name}))`,
      marks_obtained: examResults.marks_obtained,
      remarks: examResults.remarks,
    })
    .from(examResults)
    .innerJoin(exams, eq(examResults.exam_id, exams.id))
    .innerJoin(students, eq(examResults.student_id, students.id))
    .leftJoin(users, eq(students.user_id, users.id))
    .where(
      and(eq(exams.id, examId), eq(exams.organization_id, organizationId)),
    )
    .orderBy(asc(students.admission_number));
}

export interface MarkEntry {
  studentId: string;
  marksObtained: string;
  remarks?: string;
}

export async function saveExamResults(
  organizationId: string,
  examId: string,
  gradedBy: string | null,
  entries: MarkEntry[],
) {
  const exam = await getExamById(organizationId, examId);
  if (!exam) return { success: false as const, error: "Exam not found" };

  const studentIds = entries.map((e) => e.studentId);
  const validStudents = studentIds.length
    ? await db
        .select({ id: students.id })
        .from(students)
        .where(
          and(
            eq(students.organization_id, organizationId),
            inArray(students.id, studentIds),
          ),
        )
    : [];

  const validIdSet = new Set(validStudents.map((s) => s.id));
  const filtered = entries.filter((e) => validIdSet.has(e.studentId));

  if (filtered.length === 0) {
    return { success: true as const, count: 0 };
  }

  const maxMarks = Number(exam.max_marks);

  for (const entry of filtered) {
    const marks = Number(entry.marksObtained);
    if (!Number.isFinite(marks) || marks < 0 || marks > maxMarks) {
      return {
        success: false as const,
        error: `Marks must be between 0 and ${maxMarks}`,
      };
    }
  }

  await db
    .insert(examResults)
    .values(
      filtered.map((e) => ({
        exam_id: examId,
        student_id: e.studentId,
        marks_obtained: e.marksObtained,
        remarks: e.remarks?.trim() || null,
        graded_by: gradedBy,
        graded_at: new Date(),
      })),
    )
    .onConflictDoUpdate({
      target: [examResults.exam_id, examResults.student_id],
      set: {
        marks_obtained: sql`excluded.marks_obtained`,
        remarks: sql`excluded.remarks`,
        graded_by: sql`excluded.graded_by`,
        graded_at: sql`excluded.graded_at`,
      },
    });

  return { success: true as const, count: filtered.length };
}

export interface StudentReportRow {
  exam_id: string;
  exam_name: string;
  subject_name: string;
  term_name: string;
  academic_year_name: string;
  marks_obtained: string;
  max_marks: string;
  remarks: string | null;
  exam_date: Date;
}

export async function getStudentReport(
  organizationId: string,
  studentId: string,
): Promise<StudentReportRow[]> {
  return db
    .select({
      exam_id: exams.id,
      exam_name: exams.name,
      subject_name: subjects.name,
      term_name: terms.name,
      academic_year_name: academicYears.name,
      marks_obtained: examResults.marks_obtained,
      max_marks: exams.max_marks,
      remarks: examResults.remarks,
      exam_date: exams.exam_date,
    })
    .from(examResults)
    .innerJoin(exams, eq(examResults.exam_id, exams.id))
    .innerJoin(students, eq(examResults.student_id, students.id))
    .innerJoin(subjects, eq(exams.subject_id, subjects.id))
    .innerJoin(terms, eq(exams.term_id, terms.id))
    .innerJoin(academicYears, eq(exams.academic_year_id, academicYears.id))
    .where(
      and(
        eq(exams.organization_id, organizationId),
        eq(students.organization_id, organizationId),
        eq(examResults.student_id, studentId),
      ),
    )
    .orderBy(desc(exams.exam_date));
}
