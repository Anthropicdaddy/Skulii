"use server";

import { requireOrganization } from "./auth";
import {
  createStudent,
  getStudents,
  getStudentById,
  getStudentByAdmissionNumber,
  updateStudent,
  deleteStudent,
  getStreamsForOrganization,
  getClassesForOrganization,
  type CreateStudentInput,
  type UpdateStudentInput,
} from "@school-erp/db";

export async function createStudentAction(input: CreateStudentInput) {
  const { organizationId } = await requireOrganization();

  // Check for duplicate admission number within org
  const existing = await getStudentByAdmissionNumber(
    organizationId,
    input.admission_number,
  );

  if (existing) {
    return {
      success: false,
      error: "A student with this admission number already exists",
    };
  }

  try {
    const student = await createStudent(organizationId, input);
    return { success: true, data: student };
  } catch (error) {
    console.error("Create student error:", error);
    return {
      success: false,
      error: "Failed to create student",
    };
  }
}

export async function getStudentsAction({
  search,
  streamId,
  classId,
  isActive,
  page,
  pageSize,
  sortBy,
  sortOrder,
}: {
  search?: string;
  streamId?: string;
  classId?: string;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
  sortBy?: "admission_number" | "created_at";
  sortOrder?: "asc" | "desc";
}) {
  const { organizationId } = await requireOrganization();

  return getStudents({
    organizationId,
    search,
    streamId,
    classId,
    isActive,
    page,
    pageSize,
    sortBy,
    sortOrder,
  });
}

export async function getStudentAction(studentId: string) {
  const { organizationId } = await requireOrganization();
  return getStudentById(organizationId, studentId);
}

export async function updateStudentAction(
  studentId: string,
  input: UpdateStudentInput,
) {
  const { organizationId } = await requireOrganization();

  try {
    const student = await updateStudent(organizationId, studentId, input);
    if (!student) {
      return { success: false, error: "Student not found" };
    }
    return { success: true, data: student };
  } catch (error) {
    console.error("Update student error:", error);
    return { success: false, error: "Failed to update student" };
  }
}

export async function deleteStudentAction(studentId: string) {
  const { organizationId } = await requireOrganization();

  try {
    const student = await deleteStudent(organizationId, studentId);
    if (!student) {
      return { success: false, error: "Student not found" };
    }
    return { success: true };
  } catch (error) {
    console.error("Delete student error:", error);
    return { success: false, error: "Failed to delete student" };
  }
}

export async function getStreamsAction() {
  const { organizationId } = await requireOrganization();
  return getStreamsForOrganization(organizationId);
}

export async function getClassesAction() {
  const { organizationId } = await requireOrganization();
  return getClassesForOrganization(organizationId);
}
