import { db } from "../client";
import { schoolClasses, streams, subjects, teachers, users } from "../schema";
import { eq, and, asc, inArray } from "drizzle-orm";

export interface ClassWithStreams {
  id: string;
  name: string;
  level: number;
  streams: {
    id: string;
    name: string;
    class_teacher_name: string | null;
  }[];
}

export async function getClassesWithStreams(
  organizationId: string,
): Promise<ClassWithStreams[]> {
  const classes = await db
    .select({
      id: schoolClasses.id,
      name: schoolClasses.name,
      level: schoolClasses.level,
    })
    .from(schoolClasses)
    .where(eq(schoolClasses.organization_id, organizationId))
    .orderBy(asc(schoolClasses.level));

  const allStreams = await db
    .select({
      id: streams.id,
      name: streams.name,
      class_id: streams.class_id,
      class_teacher_name: users.first_name,
      class_teacher_last: users.last_name,
    })
    .from(streams)
    .innerJoin(schoolClasses, eq(streams.class_id, schoolClasses.id))
    .leftJoin(teachers, eq(streams.class_teacher_id, teachers.id))
    .leftJoin(users, eq(teachers.user_id, users.id))
    .where(eq(schoolClasses.organization_id, organizationId))
    .orderBy(asc(streams.name));

  return classes.map((cls) => ({
    ...cls,
    streams: allStreams
      .filter((s) => s.class_id === cls.id)
      .map((s) => ({
        id: s.id,
        name: s.name,
        class_teacher_name: s.class_teacher_name
          ? `${s.class_teacher_name} ${s.class_teacher_last ?? ""}`.trim()
          : null,
      })),
  }));
}

export async function createClass(
  organizationId: string,
  input: { name: string; level: number },
) {
  const [created] = await db
    .insert(schoolClasses)
    .values({
      organization_id: organizationId,
      name: input.name.trim(),
      level: input.level,
    })
    .returning();

  return created;
}

export async function deleteClass(organizationId: string, classId: string) {
  const deleted = await db
    .delete(schoolClasses)
    .where(
      and(
        eq(schoolClasses.id, classId),
        eq(schoolClasses.organization_id, organizationId),
      ),
    )
    .returning({ id: schoolClasses.id });

  return deleted[0] ?? null;
}

export async function createStream(
  organizationId: string,
  classId: string,
  input: { name: string; classTeacherId?: string },
) {
  // Ensure the class belongs to this organization
  const [cls] = await db
    .select({ id: schoolClasses.id })
    .from(schoolClasses)
    .where(
      and(
        eq(schoolClasses.id, classId),
        eq(schoolClasses.organization_id, organizationId),
      ),
    )
    .limit(1);

  if (!cls) return null;

  const [created] = await db
    .insert(streams)
    .values({
      class_id: classId,
      name: input.name.trim(),
      class_teacher_id: input.classTeacherId ?? null,
    })
    .returning();

  return created;
}

export async function deleteStream(
  organizationId: string,
  streamId: string,
) {
  // Scope through the parent class to enforce tenant isolation
  const ownedClassIds = await db
    .select({ id: schoolClasses.id })
    .from(schoolClasses)
    .where(eq(schoolClasses.organization_id, organizationId));

  if (ownedClassIds.length === 0) return null;

  const deleted = await db
    .delete(streams)
    .where(
      and(
        eq(streams.id, streamId),
        inArray(
          streams.class_id,
          ownedClassIds.map((c) => c.id),
        ),
      ),
    )
    .returning({ id: streams.id });

  return deleted[0] ?? null;
}

export async function createSubject(
  organizationId: string,
  input: { code: string; name: string; description?: string },
) {
  const [created] = await db
    .insert(subjects)
    .values({
      organization_id: organizationId,
      code: input.code.trim().toUpperCase(),
      name: input.name.trim(),
      description: input.description?.trim() || null,
    })
    .returning();

  return created;
}

export async function deleteSubject(
  organizationId: string,
  subjectId: string,
) {
  const deleted = await db
    .delete(subjects)
    .where(
      and(
        eq(subjects.id, subjectId),
        eq(subjects.organization_id, organizationId),
      ),
    )
    .returning({ id: subjects.id });

  return deleted[0] ?? null;
}
