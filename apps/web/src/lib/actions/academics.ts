"use server";

import { requireOrganization } from "./auth";
import {
  getClassesWithStreams,
  createClass,
  deleteClass,
  createStream,
  deleteStream,
  createSubject,
  deleteSubject,
  getSubjectsForOrganization,
  getAcademicContext,
} from "@school-erp/db";

export async function getAcademicContextAction() {
  const { organizationId } = await requireOrganization();
  return getAcademicContext(organizationId);
}

export async function getSetupClassesAction() {
  const { organizationId } = await requireOrganization();
  return getClassesWithStreams(organizationId);
}

export async function createClassAction(input: {
  name: string;
  level: number;
}) {
  const { organizationId } = await requireOrganization();

  if (!input.name.trim()) {
    return { success: false as const, error: "Class name is required" };
  }

  try {
    const created = await createClass(organizationId, input);
    return { success: true as const, data: created };
  } catch (error) {
    console.error("Create class error:", error);
    return { success: false as const, error: "Failed to create class" };
  }
}

export async function deleteClassAction(classId: string) {
  const { organizationId } = await requireOrganization();

  try {
    const deleted = await deleteClass(organizationId, classId);
    if (!deleted) {
      return { success: false as const, error: "Class not found" };
    }
    return { success: true as const };
  } catch (error) {
    console.error("Delete class error:", error);
    return { success: false as const, error: "Failed to delete class" };
  }
}

export async function createStreamAction(
  classId: string,
  input: { name: string; classTeacherId?: string },
) {
  const { organizationId } = await requireOrganization();

  if (!input.name.trim()) {
    return { success: false as const, error: "Stream name is required" };
  }

  try {
    const created = await createStream(organizationId, classId, input);
    if (!created) {
      return { success: false as const, error: "Class not found" };
    }
    return { success: true as const, data: created };
  } catch (error) {
    console.error("Create stream error:", error);
    return { success: false as const, error: "Failed to create stream" };
  }
}

export async function deleteStreamAction(streamId: string) {
  const { organizationId } = await requireOrganization();

  try {
    const deleted = await deleteStream(organizationId, streamId);
    if (!deleted) {
      return { success: false as const, error: "Stream not found" };
    }
    return { success: true as const };
  } catch (error) {
    console.error("Delete stream error:", error);
    return { success: false as const, error: "Failed to delete stream" };
  }
}

export async function getSetupSubjectsAction() {
  const { organizationId } = await requireOrganization();
  return getSubjectsForOrganization(organizationId);
}

export async function createSubjectAction(input: {
  code: string;
  name: string;
  description?: string;
}) {
  const { organizationId } = await requireOrganization();

  if (!input.code.trim() || !input.name.trim()) {
    return { success: false as const, error: "Code and name are required" };
  }

  try {
    const created = await createSubject(organizationId, input);
    return { success: true as const, data: created };
  } catch (error: any) {
    console.error("Create subject error:", error);
    if (error?.code === "23505") {
      return {
        success: false as const,
        error: "A subject with this code already exists",
      };
    }
    return { success: false as const, error: "Failed to create subject" };
  }
}

export async function deleteSubjectAction(subjectId: string) {
  const { organizationId } = await requireOrganization();

  try {
    const deleted = await deleteSubject(organizationId, subjectId);
    if (!deleted) {
      return { success: false as const, error: "Subject not found" };
    }
    return { success: true as const };
  } catch (error) {
    console.error("Delete subject error:", error);
    return { success: false as const, error: "Failed to delete subject" };
  }
}
