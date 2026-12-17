import { db } from "../client";
import {
  academicYears,
  schoolClasses,
  streams,
  subjects,
  teachers,
  terms,
  timetableEntries,
  users,
} from "../schema";
import { and, asc, eq, isNull, ne, sql } from "drizzle-orm";

const teacherName = sql<string>`coalesce(nullif(trim(concat(${users.first_name}, ' ', ${users.last_name})), ''), ${teachers.staff_number})`;

export interface TimetableFilters {
  classId: string;
  termId: string;
  streamId?: string;
}

export interface TimetableEntryDetails {
  id: string;
  class_id: string;
  stream_id: string | null;
  subject_id: string;
  subject_name: string;
  subject_code: string;
  teacher_id: string;
  teacher_name: string;
  day_of_week: number;
  period: number;
  start_time: string;
  end_time: string;
  room: string | null;
  academic_year_id: string;
  term_id: string;
}

/** Weekly grid entries for one class/stream and term. */
export async function getTimetable(
  organizationId: string,
  filters: TimetableFilters,
): Promise<TimetableEntryDetails[]> {
  const conditions = [
    eq(timetableEntries.organization_id, organizationId),
    eq(timetableEntries.class_id, filters.classId),
    eq(timetableEntries.term_id, filters.termId),
  ];

  if (filters.streamId) {
    conditions.push(eq(timetableEntries.stream_id, filters.streamId));
  } else {
    conditions.push(isNull(timetableEntries.stream_id));
  }

  return db
    .select({
      id: timetableEntries.id,
      class_id: timetableEntries.class_id,
      stream_id: timetableEntries.stream_id,
      subject_id: timetableEntries.subject_id,
      subject_name: subjects.name,
      subject_code: subjects.code,
      teacher_id: timetableEntries.teacher_id,
      teacher_name: teacherName,
      day_of_week: timetableEntries.day_of_week,
      period: timetableEntries.period,
      start_time: timetableEntries.start_time,
      end_time: timetableEntries.end_time,
      room: timetableEntries.room,
      academic_year_id: timetableEntries.academic_year_id,
      term_id: timetableEntries.term_id,
    })
    .from(timetableEntries)
    .innerJoin(subjects, eq(timetableEntries.subject_id, subjects.id))
    .innerJoin(teachers, eq(timetableEntries.teacher_id, teachers.id))
    .leftJoin(users, eq(teachers.user_id, users.id))
    .where(and(...conditions))
    .orderBy(asc(timetableEntries.day_of_week), asc(timetableEntries.period));
}

export interface SaveTimetableEntryInput {
  classId: string;
  streamId?: string;
  subjectId: string;
  teacherId: string;
  academicYearId: string;
  termId: string;
  dayOfWeek: number;
  period: number;
  startTime: string;
  endTime: string;
  room?: string;
}

type SaveResult =
  | { success: true; data: TimetableEntryDetails }
  | { success: false; error: string };

function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

/**
 * Create or replace a timetable slot. The existing slot and any entry being
 * edited are removed first, so each class/stream has at most one entry per
 * period. A teacher cannot be assigned to two classes in the same period.
 */
export async function saveTimetableEntry(
  organizationId: string,
  input: SaveTimetableEntryInput,
  entryId?: string,
): Promise<SaveResult> {
  if (input.dayOfWeek < 1 || input.dayOfWeek > 7) {
    return { success: false, error: "Invalid day of week" };
  }
  if (input.period < 1 || input.period > 8) {
    return { success: false, error: "Invalid period" };
  }
  if (!isValidTime(input.startTime) || !isValidTime(input.endTime)) {
    return { success: false, error: "Invalid time format" };
  }
  if (input.startTime >= input.endTime) {
    return { success: false, error: "End time must be after start time" };
  }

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
  if (!cls) return { success: false, error: "Class not found" };

  if (input.streamId) {
    const [stream] = await db
      .select({ id: streams.id })
      .from(streams)
      .innerJoin(schoolClasses, eq(streams.class_id, schoolClasses.id))
      .where(
        and(
          eq(streams.id, input.streamId),
          eq(streams.class_id, input.classId),
          eq(schoolClasses.organization_id, organizationId),
        ),
      )
      .limit(1);
    if (!stream) return { success: false, error: "Stream not found" };
  }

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
  if (!subject) return { success: false, error: "Subject not found" };

  const [teacher] = await db
    .select({ id: teachers.id })
    .from(teachers)
    .where(
      and(
        eq(teachers.id, input.teacherId),
        eq(teachers.organization_id, organizationId),
        eq(teachers.is_active, true),
      ),
    )
    .limit(1);
  if (!teacher) return { success: false, error: "Active teacher not found" };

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
  if (!year) return { success: false, error: "Academic year not found" };

  const [term] = await db
    .select({ id: terms.id, name: terms.name })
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
  if (!term) return { success: false, error: "Term not found" };

  // A teacher cannot teach two classes at the same time in the same term.
  const conflictConditions = [
    eq(timetableEntries.organization_id, organizationId),
    eq(timetableEntries.teacher_id, input.teacherId),
    eq(timetableEntries.day_of_week, input.dayOfWeek),
    eq(timetableEntries.period, input.period),
    eq(timetableEntries.academic_year_id, input.academicYearId),
    eq(timetableEntries.term_id, input.termId),
  ];
  if (entryId) {
    conflictConditions.push(ne(timetableEntries.id, entryId));
  }

  const [conflict] = await db
    .select({
      className: schoolClasses.name,
      streamName: streams.name,
      teacherName,
    })
    .from(timetableEntries)
    .innerJoin(schoolClasses, eq(timetableEntries.class_id, schoolClasses.id))
    .leftJoin(streams, eq(timetableEntries.stream_id, streams.id))
    .innerJoin(teachers, eq(timetableEntries.teacher_id, teachers.id))
    .leftJoin(users, eq(teachers.user_id, users.id))
    .where(and(...conflictConditions))
    .limit(1);

  if (conflict) {
    return {
      success: false,
      error: `${conflict.teacherName} is already assigned to ${conflict.className}${conflict.streamName ? ` ${conflict.streamName}` : ""} in this period`,
    };
  }

  if (entryId) {
    const existing = await db
      .delete(timetableEntries)
      .where(
        and(
          eq(timetableEntries.id, entryId),
          eq(timetableEntries.organization_id, organizationId),
        ),
      )
      .returning({ id: timetableEntries.id });
    if (existing.length === 0) {
      return { success: false, error: "Timetable entry not found" };
    }
  }

  // Replace the occupant of the target slot (unless it is the entry being edited).
  const slotConditions = [
    eq(timetableEntries.organization_id, organizationId),
    eq(timetableEntries.class_id, input.classId),
    eq(timetableEntries.day_of_week, input.dayOfWeek),
    eq(timetableEntries.period, input.period),
    eq(timetableEntries.academic_year_id, input.academicYearId),
    eq(timetableEntries.term_id, input.termId),
    input.streamId
      ? eq(timetableEntries.stream_id, input.streamId)
      : isNull(timetableEntries.stream_id),
  ];
  if (entryId) {
    slotConditions.push(ne(timetableEntries.id, entryId));
  }
  await db.delete(timetableEntries).where(and(...slotConditions));

  const [created] = await db
    .insert(timetableEntries)
    .values({
      organization_id: organizationId,
      class_id: input.classId,
      stream_id: input.streamId || null,
      subject_id: input.subjectId,
      teacher_id: input.teacherId,
      day_of_week: input.dayOfWeek,
      period: input.period,
      start_time: input.startTime,
      end_time: input.endTime,
      room: input.room?.trim() || null,
      academic_year_id: input.academicYearId,
      term_id: input.termId,
    })
    .returning({ id: timetableEntries.id });

  const [entry] = await db
    .select({
      id: timetableEntries.id,
      class_id: timetableEntries.class_id,
      stream_id: timetableEntries.stream_id,
      subject_id: timetableEntries.subject_id,
      subject_name: subjects.name,
      subject_code: subjects.code,
      teacher_id: timetableEntries.teacher_id,
      teacher_name: teacherName,
      day_of_week: timetableEntries.day_of_week,
      period: timetableEntries.period,
      start_time: timetableEntries.start_time,
      end_time: timetableEntries.end_time,
      room: timetableEntries.room,
      academic_year_id: timetableEntries.academic_year_id,
      term_id: timetableEntries.term_id,
    })
    .from(timetableEntries)
    .innerJoin(subjects, eq(timetableEntries.subject_id, subjects.id))
    .innerJoin(teachers, eq(timetableEntries.teacher_id, teachers.id))
    .leftJoin(users, eq(teachers.user_id, users.id))
    .where(eq(timetableEntries.id, created.id))
    .limit(1);

  return { success: true, data: entry };
}

export async function deleteTimetableEntry(
  organizationId: string,
  entryId: string,
) {
  const deleted = await db
    .delete(timetableEntries)
    .where(
      and(
        eq(timetableEntries.id, entryId),
        eq(timetableEntries.organization_id, organizationId),
      ),
    )
    .returning({ id: timetableEntries.id });

  return deleted[0] ?? null;
}
