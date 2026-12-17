"use server";

import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@school-erp/db";
import { users } from "@school-erp/db/src/schema";
import { eq } from "drizzle-orm";

export async function getCurrentUserOrganizationId(): Promise<{
  organizationId: string | null;
  userId: string | null;
  role: string | null;
}> {
  const { userId, sessionClaims } = await auth();

  if (!userId) {
    return { organizationId: null, userId: null, role: null };
  }

  // Look up our internal user record to get organization_id
  const [user] = await db
    .select({
      organization_id: users.organization_id,
      role: users.role,
    })
    .from(users)
    .where(eq(users.clerk_user_id, userId));

  if (!user) {
    return { organizationId: null, userId, role: null };
  }

  return {
    organizationId: user.organization_id,
    userId,
    role: user.role,
  };
}

export async function requireOrganization() {
  const { organizationId, userId, role } =
    await getCurrentUserOrganizationId();

  if (!userId) {
    redirect("/sign-in");
  }

  if (!organizationId) {
    // Signed in but no school set up yet
    redirect("/onboarding");
  }

  return { organizationId, userId, role };
}
