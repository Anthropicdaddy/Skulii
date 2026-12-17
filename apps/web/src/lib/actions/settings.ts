"use server";

import { requireOrganization } from "./auth";
import { getOrganizationSettings } from "@school-erp/db";

export async function getSettingsAction() {
  const { organizationId } = await requireOrganization();
  return getOrganizationSettings(organizationId);
}
