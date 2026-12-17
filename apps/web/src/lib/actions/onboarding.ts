"use server";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getUserByClerkId, provisionSchool } from "@school-erp/db";

export async function getProvisioningStatus(): Promise<{
  provisioned: boolean;
  organizationId: string | null;
}> {
  const { userId } = await auth();

  if (!userId) {
    return { provisioned: false, organizationId: null };
  }

  const user = await getUserByClerkId(userId);

  if (!user) {
    return { provisioned: false, organizationId: null };
  }

  return { provisioned: true, organizationId: user.organization_id };
}

export async function provisionSchoolAction(input: {
  schoolName: string;
}): Promise<{ success: boolean; error?: string }> {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const schoolName = input.schoolName.trim();

  if (schoolName.length < 2) {
    return { success: false, error: "School name is too short" };
  }

  try {
    const client = await clerkClient();
    const clerkUser = await client.users.getUser(userId);

    const email =
      clerkUser.primaryEmailAddress?.emailAddress ??
      clerkUser.emailAddresses[0]?.emailAddress ??
      "admin@school.local";

    await provisionSchool({
      clerkUserId: userId,
      email,
      firstName: clerkUser.firstName ?? "",
      lastName: clerkUser.lastName ?? "",
      schoolName,
    });

    try {
      await client.users.updateUserMetadata(userId, {
        publicMetadata: { role: "school_admin" },
      });
    } catch (metadataError) {
      console.error("Failed to set Clerk metadata:", metadataError);
    }

    return { success: true };
  } catch (error) {
    console.error("Provisioning error:", error);
    return { success: false, error: "Failed to set up your school. Please try again." };
  }
}
