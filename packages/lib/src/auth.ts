import { Clerk } from "@clerk/clerk-sdk-node";

export const clerk = new Clerk({ secretKey: process.env.CLERK_SECRET_KEY! });

export type UserRole =
  | "super_admin"
  | "school_admin"
  | "teacher"
  | "student"
  | "parent";

export const ROLE_HIERARCHY: Record<UserRole, number> = {
  super_admin: 5,
  school_admin: 4,
  teacher: 3,
  parent: 2,
  student: 1,
};

export function hasRole(userRole: UserRole, required: UserRole): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[required];
}

export function isAdminOrAbove(userRole: UserRole): boolean {
  return hasRole(userRole, "school_admin");
}

export function isTeacherOrAbove(userRole: UserRole): boolean {
  return hasRole(userRole, "teacher");
}
