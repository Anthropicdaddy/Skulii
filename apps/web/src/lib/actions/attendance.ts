"use server";

import { requireOrganization } from "./auth";
import {
  bulkMarkAttendance,
  getAttendance,
  getAttendanceStats,
  getStudentsForAttendance,
  getExistingAttendance,
  getClassesForOrganization,
  getStreamsForOrganization,
  type BulkMarkAttendanceInput,
} from "@school-erp/db";

export async function getClassesForAttendanceAction() {
  const { organizationId } = await requireOrganization();
  return getClassesForOrganization(organizationId);
}

export async function getStreamsForClassAction(classId: string) {
  const { organizationId } = await requireOrganization();
  const streams = await getStreamsForOrganization(organizationId);
  return streams.filter((s: any) => s.class_id === classId);
}

export async function markAttendanceAction(input: BulkMarkAttendanceInput) {
  const { organizationId, userId } = await requireOrganization();

  if (!userId) {
    return { success: false, error: "User not authenticated" };
  }

  try {
    const results = await bulkMarkAttendance(organizationId, userId, input);
    return { success: true, data: results };
  } catch (error) {
    console.error("Mark attendance error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to mark attendance",
    };
  }
}

export async function getAttendanceAction({
  classId,
  streamId,
  studentId,
  dateFrom,
  dateTo,
  status,
  page,
  pageSize,
}: {
  classId?: string;
  streamId?: string;
  studentId?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}) {
  const { organizationId } = await requireOrganization();

  return getAttendance({
    organizationId,
    classId,
    streamId,
    studentId,
    dateFrom,
    dateTo,
    status,
    page,
    pageSize,
  });
}

export async function getAttendanceStatsAction({
  classId,
  dateFrom,
  dateTo,
}: {
  classId?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  const { organizationId } = await requireOrganization();

  return getAttendanceStats(organizationId, classId, dateFrom, dateTo);
}

export async function getStudentsForClassAction({
  classId,
  streamId,
}: {
  classId: string;
  streamId?: string;
}) {
  const { organizationId } = await requireOrganization();

  return getStudentsForAttendance(organizationId, classId, streamId);
}

export async function getExistingAttendanceAction({
  classId,
  date,
}: {
  classId: string;
  date: string;
}) {
  const { organizationId } = await requireOrganization();

  return getExistingAttendance(organizationId, classId, date);
}

export async function getClassesAction() {
  const { organizationId } = await requireOrganization();
  return getClassesForOrganization(organizationId);
}

export async function getStreamsAction() {
  const { organizationId } = await requireOrganization();
  return getStreamsForOrganization(organizationId);
}
