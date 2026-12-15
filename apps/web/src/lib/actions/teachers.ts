"use server";

import { requireOrganization } from "./auth";
import {
  createTeacher,
  getTeachers,
  getTeacherById,
  getTeacherByStaffNumber,
  updateTeacher,
  deleteTeacher,
  getSubjectsForOrganization,
  type CreateTeacherInput,
  type UpdateTeacherInput,
} from "@school-erp/db";

export async function createTeacherAction(input: CreateTeacherInput) {
  const { organizationId } = await requireOrganization();

  // Check for duplicate staff number within org
  const existing = await getTeacherByStaffNumber(
    organizationId,
    input.staff_number,
  );

  if (existing) {
    return {
      success: false,
      error: "A teacher with this staff number already exists",
    };
  }

  try {
    const teacher = await createTeacher(organizationId, input);
    return { success: true, data: teacher };
  } catch (error) {
    console.error("Create teacher error:", error);
    return {
      success: false,
      error: "Failed to create teacher",
    };
  }
}

export async function getTeachersAction({
  search,
  isActive,
  page,
  pageSize,
  sortBy,
  sortOrder,
}: {
  search?: string;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
  sortBy?: "staff_number" | "created_at";
  sortOrder?: "asc" | "desc";
}) {
  const { organizationId } = await requireOrganization();

  return getTeachers({
    organizationId,
    search,
    isActive,
    page,
    pageSize,
    sortBy,
    sortOrder,
  });
}

export async function getTeacherAction(teacherId: string) {
  const { organizationId } = await requireOrganization();
  return getTeacherById(organizationId, teacherId);
}

export async function updateTeacherAction(
  teacherId: string,
  input: UpdateTeacherInput,
) {
  const { organizationId } = await requireOrganization();

  try {
    const teacher = await updateTeacher(organizationId, teacherId, input);
    if (!teacher) {
      return { success: false, error: "Teacher not found" };
    }
    return { success: true, data: teacher };
  } catch (error) {
    console.error("Update teacher error:", error);
    return { success: false, error: "Failed to update teacher" };
  }
}

export async function deleteTeacherAction(teacherId: string) {
  const { organizationId } = await requireOrganization();

  try {
    const teacher = await deleteTeacher(organizationId, teacherId);
    if (!teacher) {
      return { success: false, error: "Teacher not found" };
    }
    return { success: true };
  } catch (error) {
    console.error("Delete teacher error:", error);
    return { success: false, error: "Failed to delete teacher" };
  }
}

export async function getSubjectsAction() {
  const { organizationId } = await requireOrganization();
  return getSubjectsForOrganization(organizationId);
}
