import "server-only";

import type { CareCategory, CareSeverity, CareStatus } from "@prisma/client";

import { type SessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assert, canAccessSpecialCare } from "@/lib/rbac";

/**
 * Dedicated data-access layer for the one module holding sensitive personal
 * data. Nothing outside this file may query StudentSpecialCare or
 * SpecialCareFollowUp — keeping every path in one place means the access check
 * cannot be forgotten by a future caller reaching for a generic helper.
 */

function guard(user: SessionUser) {
  assert(canAccessSpecialCare(user), "Special care records are restricted.");
}

export async function listCareRecords(user: SessionUser) {
  guard(user);
  return prisma.studentSpecialCare.findMany({
    include: {
      student: { include: { batch: true } },
      flaggedBy: { select: { id: true, name: true } },
      _count: { select: { followUps: true } },
    },
    orderBy: [{ status: "asc" }, { flaggedDate: "desc" }],
  });
}

export async function getCareRecord(user: SessionUser, id: string) {
  guard(user);
  return prisma.studentSpecialCare.findUnique({
    where: { id },
    include: {
      student: { include: { batch: true } },
      flaggedBy: { select: { id: true, name: true } },
      followUps: {
        include: { followUpBy: { select: { id: true, name: true } } },
        orderBy: { actionDate: "desc" },
      },
    },
  });
}

export async function countOpenCareRecords(user: SessionUser) {
  if (!canAccessSpecialCare(user)) return null; // dashboard hides the tile entirely
  return prisma.studentSpecialCare.count({ where: { status: { not: "RESOLVED" } } });
}

export async function createCareRecord(
  user: SessionUser,
  data: {
    studentId: string;
    category: CareCategory;
    description: string;
    severity: CareSeverity;
    status: CareStatus;
  },
) {
  guard(user);
  return prisma.studentSpecialCare.create({
    data: { ...data, flaggedById: user.id },
  });
}

export async function updateCareRecord(
  user: SessionUser,
  id: string,
  data: {
    category: CareCategory;
    description: string;
    severity: CareSeverity;
    status: CareStatus;
  },
) {
  guard(user);
  return prisma.studentSpecialCare.update({ where: { id }, data });
}

export async function deleteCareRecord(user: SessionUser, id: string) {
  guard(user);
  return prisma.studentSpecialCare.delete({ where: { id } });
}

export async function addFollowUp(
  user: SessionUser,
  data: {
    careRecordId: string;
    actionDate: Date;
    actionTaken: string;
    nextSteps?: string | null;
  },
) {
  guard(user);
  return prisma.specialCareFollowUp.create({
    data: { ...data, followUpById: user.id },
  });
}

export async function deleteFollowUp(user: SessionUser, id: string) {
  guard(user);
  return prisma.specialCareFollowUp.delete({ where: { id } });
}
