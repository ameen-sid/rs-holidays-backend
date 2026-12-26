import crypto from "node:crypto";
import { PrismaClient, Prisma } from "@prisma/client";
import { prisma as defaultPrisma } from "../database/prisma";
import { AppError } from "../utils/helpers/app-error";
import {
  CreateEnquiryInput,
  AssignEnquiryInput,
  UpdateEnquiryInput,
  EnquiryQueryInput,
} from "../validators/enquiry.validator";

const enquiryInclude = {
  package: {
    select: {
      id: true,
      packageName: true,
      state: true,
      toPlace: true,
      prices: true,
    },
  },
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      mobile: true,
      role: true,
    },
  },
  assignedAgent: {
    select: {
      id: true,
      name: true,
      email: true,
      mobile: true,
      role: true,
    },
  },
  history: {
    orderBy: { createdAt: "desc" as const },
  },
};

function generateEnquiryCode(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `ENQ-${y}${m}${d}-${suffix}`;
}

export class EnquiryService {
  constructor(private readonly prisma: PrismaClient = defaultPrisma) {}

  async createEnquiry(
    data: CreateEnquiryInput,
    userId?: number,
    actorName?: string
  ) {
    if (data.packageId) {
      const pkg = await this.prisma.allPackages.findUnique({
        where: { id: data.packageId },
        select: { id: true },
      });
      if (!pkg) {
        throw new AppError("Referenced package not found.", 404);
      }
    }

    const enquiryCode = generateEnquiryCode();

    const enquiry = await this.prisma.enquiry.create({
      data: {
        enquiryCode,
        enquiryType: data.enquiryType || "USER_QUERY",
        customerName: data.customerName,
        email: data.email.toLowerCase(),
        phone: data.phone,
        subject: data.subject ?? null,
        message: data.message,
        destination: data.destination ?? null,
        travelDate: data.travelDate ?? null,
        travelers: data.travelers ?? null,
        budget: data.budget ?? null,
        packageId: data.packageId ?? null,
        userId: userId ?? null,
        priority: data.priority || "MEDIUM",
        status: "NEW",
        history: {
          create: {
            actorId: userId ?? null,
            actorName: actorName || data.customerName,
            action: "CREATED",
            toStatus: "NEW",
            note: `Enquiry submitted (${data.enquiryType || "USER_QUERY"})`,
          },
        },
      },
      include: enquiryInclude,
    });

    return enquiry;
  }

  async getMyEnquiries(userId: number, page = 1, limit = 20) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const skip = (safePage - 1) * safeLimit;

    const where: Prisma.EnquiryWhereInput = { userId };

    const [enquiries, total] = await Promise.all([
      this.prisma.enquiry.findMany({
        where,
        skip,
        take: safeLimit,
        orderBy: { createdAt: "desc" },
        include: enquiryInclude,
      }),
      this.prisma.enquiry.count({ where }),
    ]);

    return {
      enquiries,
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit) || 1,
      },
    };
  }

  async getAllEnquiries(
    query: EnquiryQueryInput,
    restrictToAgentId?: number
  ) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.EnquiryWhereInput = {};

    if (restrictToAgentId) {
      where.assignedAgentId = restrictToAgentId;
    } else if (query.assignedAgentId) {
      where.assignedAgentId = query.assignedAgentId;
    }

    if (query.enquiryType && query.enquiryType !== "ALL") {
      where.enquiryType = query.enquiryType.toUpperCase();
    }

    if (query.status && query.status !== "ALL") {
      where.status = query.status.toUpperCase();
    }

    if (query.priority && query.priority !== "ALL") {
      where.priority = query.priority.toUpperCase();
    }

    if (query.search && query.search.trim()) {
      const s = query.search.trim();
      where.OR = [
        { enquiryCode: { contains: s } },
        { customerName: { contains: s } },
        { email: { contains: s } },
        { phone: { contains: s } },
        { destination: { contains: s } },
        { subject: { contains: s } },
        { message: { contains: s } },
      ];
    }

    const baseStatsWhere: Prisma.EnquiryWhereInput = restrictToAgentId
      ? { assignedAgentId: restrictToAgentId }
      : {};

    const [enquiries, total, statusGroups] = await Promise.all([
      this.prisma.enquiry.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: enquiryInclude,
      }),
      this.prisma.enquiry.count({ where }),
      this.prisma.enquiry.groupBy({
        by: ["status"],
        where: baseStatsWhere,
        _count: { _all: true },
      }),
    ]);

    const statusCounts: Record<string, number> = {
      NEW: 0,
      ASSIGNED: 0,
      IN_PROGRESS: 0,
      FOLLOW_UP: 0,
      RESOLVED: 0,
      CLOSED: 0,
    };
    let totalAll = 0;
    for (const row of statusGroups) {
      statusCounts[row.status] = row._count._all;
      totalAll += row._count._all;
    }

    return {
      enquiries,
      stats: {
        total: totalAll,
        newCount: statusCounts.NEW ?? 0,
        assignedCount: statusCounts.ASSIGNED ?? 0,
        inProgressCount: statusCounts.IN_PROGRESS ?? 0,
        followUpCount: statusCounts.FOLLOW_UP ?? 0,
        resolvedCount: (statusCounts.RESOLVED ?? 0) + (statusCounts.CLOSED ?? 0),
      },
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async getEnquiryById(id: number, requesterRole: string, requesterId: number) {
    const enquiry = await this.prisma.enquiry.findUnique({
      where: { id },
      include: enquiryInclude,
    });

    if (!enquiry) {
      throw new AppError("Enquiry not found.", 404);
    }

    if (
      requesterRole.toUpperCase() === "AGENT" &&
      enquiry.assignedAgentId !== requesterId
    ) {
      throw new AppError("Forbidden: This enquiry is not assigned to you.", 403);
    }

    return enquiry;
  }

  async assignEnquiry(
    id: number,
    data: AssignEnquiryInput,
    adminId: number,
    adminName: string
  ) {
    const [existing, agent] = await Promise.all([
      this.prisma.enquiry.findUnique({ where: { id } }),
      this.prisma.user.findUnique({
        where: { id: data.assignedAgentId },
        select: { id: true, name: true, role: true, accountStatus: true },
      }),
    ]);

    if (!existing) {
      throw new AppError("Enquiry not found.", 404);
    }

    if (!agent || (agent.role.toUpperCase() !== "AGENT" && agent.role.toUpperCase() !== "ADMIN")) {
      throw new AppError("Selected assignee must be a valid active agent or admin.", 400);
    }

    if (agent.accountStatus !== "ACTIVE") {
      throw new AppError("Cannot assign enquiry to an inactive agent.", 400);
    }

    const nextStatus = existing.status === "NEW" ? "ASSIGNED" : existing.status;

    const updated = await this.prisma.enquiry.update({
      where: { id },
      data: {
        assignedAgentId: agent.id,
        status: nextStatus,
        history: {
          create: {
            actorId: adminId,
            actorName: adminName,
            action: "ASSIGNED",
            fromStatus: existing.status,
            toStatus: nextStatus,
            assignedToId: agent.id,
            note: data.note || `Assigned to ${agent.name}`,
          },
        },
      },
      include: enquiryInclude,
    });

    return updated;
  }

  async updateEnquiry(
    id: number,
    data: UpdateEnquiryInput,
    actorId: number,
    actorName: string,
    actorRole: string
  ) {
    const existing = await this.prisma.enquiry.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError("Enquiry not found.", 404);
    }

    if (
      actorRole.toUpperCase() === "AGENT" &&
      existing.assignedAgentId !== actorId
    ) {
      throw new AppError("Forbidden: You can only update enquiries assigned to you.", 403);
    }

    const nextStatus = data.status ?? existing.status;
    const isResolving =
      (nextStatus === "RESOLVED" || nextStatus === "CLOSED") &&
      !existing.resolvedAt;

    const updateData: Prisma.EnquiryUpdateInput = {
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.priority !== undefined ? { priority: data.priority } : {}),
      ...(data.followUpDate !== undefined
        ? { followUpDate: data.followUpDate ? new Date(data.followUpDate) : null }
        : {}),
      ...(data.internalNotes !== undefined ? { internalNotes: data.internalNotes } : {}),
      ...(data.resolutionNotes !== undefined ? { resolutionNotes: data.resolutionNotes } : {}),
      ...(isResolving ? { resolvedAt: new Date() } : {}),
      history: {
        create: {
          actorId,
          actorName,
          action:
            nextStatus === "RESOLVED" || nextStatus === "CLOSED"
              ? "RESOLVED"
              : data.status && data.status !== existing.status
                ? "STATUS_CHANGED"
                : "NOTE_ADDED",
          fromStatus: existing.status,
          toStatus: nextStatus,
          note:
            data.note ||
            data.resolutionNotes ||
            (data.status && data.status !== existing.status
              ? `Status changed from ${existing.status} to ${nextStatus}`
              : "Enquiry details updated"),
        },
      },
    };

    const updated = await this.prisma.enquiry.update({
      where: { id },
      data: updateData,
      include: enquiryInclude,
    });

    return updated;
  }

  async deleteEnquiry(id: number) {
    const existing = await this.prisma.enquiry.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError("Enquiry not found.", 404);
    }
    await this.prisma.enquiry.delete({ where: { id } });
    return { message: "Enquiry deleted successfully." };
  }
}

export const enquiryService = new EnquiryService();
