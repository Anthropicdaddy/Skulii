import { db } from "../client";
import {
  organizations,
  users,
  academicYears,
  terms,
  students,
  teachers,
  schoolClasses,
  subjects,
} from "../schema";
import { and, eq, sql } from "drizzle-orm";

export async function getUserByClerkId(clerkUserId: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.clerk_user_id, clerkUserId))
    .limit(1);

  return user ?? null;
}

function generateSchoolCode(name: string): string {
  const slug = name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "")
    .slice(0, 6);

  return slug.length >= 3 ? slug : `SCH${Date.now().toString(36).toUpperCase().slice(-4)}`;
}

async function ensureUniqueSchoolCode(base: string): Promise<string> {
  let candidate = base;
  let attempt = 1;

  while (true) {
    const existing = await db
      .select({ id: organizations.id })
      .from(organizations)
      .where(eq(organizations.code, candidate))
      .limit(1);

    if (existing.length === 0) return candidate;

    attempt += 1;
    candidate = `${base.slice(0, 4)}${attempt}`;
  }
}

export interface ProvisionSchoolInput {
  clerkUserId: string;
  email: string;
  firstName: string;
  lastName: string;
  schoolName: string;
}

export async function provisionSchool(input: ProvisionSchoolInput) {
  const existing = await getUserByClerkId(input.clerkUserId);
  if (existing) {
    return { organizationId: existing.organization_id, userId: existing.id };
  }

  const code = await ensureUniqueSchoolCode(generateSchoolCode(input.schoolName));

  const [organization] = await db
    .insert(organizations)
    .values({
      name: input.schoolName.trim(),
      code,
    })
    .returning({ id: organizations.id });

  const [user] = await db
    .insert(users)
    .values({
      clerk_user_id: input.clerkUserId,
      email: input.email,
      first_name: input.firstName || "Admin",
      last_name: input.lastName || "User",
      role: "school_admin",
      organization_id: organization.id,
      email_verified: true,
    })
    .returning({ id: users.id });

  const now = new Date();
  const year = now.getFullYear();

  const [academicYear] = await db
    .insert(academicYears)
    .values({
      organization_id: organization.id,
      name: String(year),
      start_date: new Date(`${year}-01-01T00:00:00Z`),
      end_date: new Date(`${year}-12-31T23:59:59Z`),
      is_current: true,
    })
    .returning({ id: academicYears.id });

  const termDefs = [
    { name: "Term 1", start: `${year}-01-01`, end: `${year}-04-10` },
    { name: "Term 2", start: `${year}-04-25`, end: `${year}-08-01` },
    { name: "Term 3", start: `${year}-08-15`, end: `${year}-12-31` },
  ];

  const today = now.getTime();
  await db.insert(terms).values(
    termDefs.map((t) => ({
      academic_year_id: academicYear.id,
      name: t.name,
      start_date: new Date(`${t.start}T00:00:00Z`),
      end_date: new Date(`${t.end}T23:59:59Z`),
      is_current:
        today >= new Date(`${t.start}T00:00:00Z`).getTime() &&
        today <= new Date(`${t.end}T23:59:59Z`).getTime(),
    })),
  );

  return { organizationId: organization.id, userId: user.id };
}

export async function getAcademicContext(organizationId: string) {
  const [year] = await db
    .select()
    .from(academicYears)
    .where(
      and(
        eq(academicYears.organization_id, organizationId),
        eq(academicYears.is_current, true),
      ),
    )
    .limit(1);

  if (!year) return { academicYear: null, terms: [] as (typeof terms.$inferSelect)[] };

  const yearTerms = await db
    .select()
    .from(terms)
    .where(eq(terms.academic_year_id, year.id));

  return { academicYear: year, terms: yearTerms };
}

export async function getOrganizationSettings(organizationId: string) {
  const [organization] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1);

  if (!organization) return null;

  const [stats] = await db
    .select({
      users: sql<number>`(select count(*) from ${users} where ${users.organization_id} = ${organizationId})::int`,
      students: sql<number>`(select count(*) from ${students} where ${students.organization_id} = ${organizationId})::int`,
      teachers: sql<number>`(select count(*) from ${teachers} where ${teachers.organization_id} = ${organizationId})::int`,
      classes: sql<number>`(select count(*) from ${schoolClasses} where ${schoolClasses.organization_id} = ${organizationId})::int`,
      subjects: sql<number>`(select count(*) from ${subjects} where ${subjects.organization_id} = ${organizationId})::int`,
    })
    .from(organizations)
    .where(eq(organizations.id, organizationId));

  return { organization, stats };
}
