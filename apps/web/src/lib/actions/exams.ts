"use server";

import { requireOrganization } from "./auth";
import {
  getExams,
  getExamById,
  createExam,
  deleteExam,
  getStudentsForExam,
  getExamResults,
  saveExamResults,
  getStudentReport,
  type ExamListOptions,
  type MarkEntry,
} from "@school-erp/db";

export async function getExamsAction(options: ExamListOptions = {}) {
  const { organizationId } = await requireOrganization();
  return getExams(organizationId, options);
}

export async function getExamAction(examId: string) {
  const { organizationId } = await requireOrganization();
  return getExamById(organizationId, examId);
}

export async function createExamAction(input: {
  name: string;
  academicYearId: string;
  termId: string;
  subjectId: string;
  classId: string;
  maxMarks: string;
  examDate: string;
}) {
  const { organizationId } = await requireOrganization();

  if (
    !input.name.trim() ||
    !input.maxMarks.trim() ||
    !input.examDate ||
    Number(input.maxMarks) <= 0
  ) {
    return { success: false as const, error: "Please fill in all required fields" };
  }

  try {
    const created = await createExam(organizationId, {
      ...input,
      examDate: new Date(input.examDate),
    });

    if (!created) {
      return {
        success: false as const,
        error: "Invalid year, term, subject or class",
      };
    }

    return { success: true as const, data: created };
  } catch (error) {
    console.error("Create exam error:", error);
    return { success: false as const, error: "Failed to create exam" };
  }
}

export async function deleteExamAction(examId: string) {
  const { organizationId } = await requireOrganization();

  try {
    const deleted = await deleteExam(organizationId, examId);
    if (!deleted) {
      return { success: false as const, error: "Exam not found" };
    }
    return { success: true as const };
  } catch (error) {
    console.error("Delete exam error:", error);
    return { success: false as const, error: "Failed to delete exam" };
  }
}

export async function getStudentsForExamAction(classId: string) {
  const { organizationId } = await requireOrganization();
  return getStudentsForExam(organizationId, classId);
}

export async function getExamResultsAction(examId: string) {
  const { organizationId } = await requireOrganization();
  return getExamResults(organizationId, examId);
}

export async function saveExamResultsAction(
  examId: string,
  entries: MarkEntry[],
) {
  const { organizationId, userId } = await requireOrganization();

  try {
    return await saveExamResults(
      organizationId,
      examId,
      userId,
      entries,
    );
  } catch (error) {
    console.error("Save results error:", error);
    return { success: false as const, error: "Failed to save results" };
  }
}

export async function getStudentReportAction(studentId: string) {
  const { organizationId } = await requireOrganization();
  return getStudentReport(organizationId, studentId);
}
