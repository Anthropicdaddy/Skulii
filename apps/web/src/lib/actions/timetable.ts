"use server";

import { requireOrganization } from "./auth";
import {
  getTimetable,
  saveTimetableEntry,
  deleteTimetableEntry,
  type TimetableFilters,
  type SaveTimetableEntryInput,
} from "@school-erp/db";

export async function getTimetableAction(filters: TimetableFilters) {
  const { organizationId } = await requireOrganization();
  return getTimetable(organizationId, filters);
}

export async function saveTimetableEntryAction(
  input: SaveTimetableEntryInput,
  entryId?: string,
) {
  const { organizationId } = await requireOrganization();

  try {
    return await saveTimetableEntry(organizationId, input, entryId);
  } catch (error) {
    console.error("Save timetable entry error:", error);
    return { success: false as const, error: "Failed to save timetable entry" };
  }
}

export async function deleteTimetableEntryAction(entryId: string) {
  const { organizationId } = await requireOrganization();

  try {
    const deleted = await deleteTimetableEntry(organizationId, entryId);
    if (!deleted) {
      return { success: false as const, error: "Timetable entry not found" };
    }
    return { success: true as const };
  } catch (error) {
    console.error("Delete timetable entry error:", error);
    return { success: false as const, error: "Failed to delete timetable entry" };
  }
}
