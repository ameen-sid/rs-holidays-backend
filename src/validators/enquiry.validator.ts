import { z } from "zod";

export const ENQUIRY_TYPES = [
  "USER_QUERY",
  "AGENT_QUERY",
  "SUPPORT",
  "PACKAGE_ENQUIRY",
  "CALLBACK",
] as const;

export const ENQUIRY_STATUSES = [
  "NEW",
  "ASSIGNED",
  "IN_PROGRESS",
  "FOLLOW_UP",
  "RESOLVED",
  "CLOSED",
] as const;

export const ENQUIRY_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;

export const createEnquirySchema = z.object({
  enquiryType: z.enum(ENQUIRY_TYPES).optional().default("USER_QUERY"),
  customerName: z.string().trim().min(2, "Name is required").max(150),
  email: z.string().trim().email("Valid email address is required").max(255),
  phone: z
    .string()
    .trim()
    .min(7, "Valid phone number is required")
    .max(30),
  subject: z.string().trim().max(255).optional().nullable(),
  message: z.string().trim().min(3, "Please enter your query or message").max(5000),
  destination: z.string().trim().max(150).optional().nullable(),
  travelDate: z.string().trim().max(50).optional().nullable(),
  travelers: z.coerce.number().int().min(1).max(500).optional().nullable(),
  budget: z.string().trim().max(100).optional().nullable(),
  packageId: z.coerce.number().int().positive().optional().nullable(),
  priority: z.enum(ENQUIRY_PRIORITIES).optional().default("MEDIUM"),
});

export const assignEnquirySchema = z.object({
  assignedAgentId: z.coerce.number().int().positive("Valid agent ID is required"),
  note: z.string().trim().max(1000).optional(),
});

export const updateEnquirySchema = z.object({
  status: z.enum(ENQUIRY_STATUSES).optional(),
  priority: z.enum(ENQUIRY_PRIORITIES).optional(),
  followUpDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)).optional().nullable(),
  internalNotes: z.string().trim().max(5000).optional().nullable(),
  resolutionNotes: z.string().trim().max(5000).optional().nullable(),
  note: z.string().trim().max(1000).optional(),
});

export const enquiryQuerySchema = z.object({
  enquiryType: z.string().optional(),
  status: z.string().optional(),
  priority: z.string().optional(),
  assignedAgentId: z.coerce.number().int().positive().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export type CreateEnquiryInput = z.infer<typeof createEnquirySchema>;
export type AssignEnquiryInput = z.infer<typeof assignEnquirySchema>;
export type UpdateEnquiryInput = z.infer<typeof updateEnquirySchema>;
export type EnquiryQueryInput = z.infer<typeof enquiryQuerySchema>;
