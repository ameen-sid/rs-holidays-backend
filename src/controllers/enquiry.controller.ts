import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { enquiryService } from "../services/enquiry.service";
import {
  createEnquirySchema,
  assignEnquirySchema,
  updateEnquirySchema,
  enquiryQuerySchema,
} from "../validators/enquiry.validator";
import { AppError } from "../utils/helpers/app-error";
import { extractTokenFromRequest } from "../middlewares/auth.middleware";
import { verifyJwtToken } from "../utils/token";

function handleError(error: any, res: Response, next: NextFunction): void {
  if (error instanceof z.ZodError) {
    res.status(400).json({
      success: false,
      message: error.issues[0]?.message || "Validation error",
      errors: error.issues,
    });
    return;
  }
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }
  next(error);
}

/**
 * POST /api/enquiries
 * Public (with optional authenticated user linkage)
 */
export async function createEnquiry(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const validated = createEnquirySchema.parse(req.body);

    // Optional user linkage if caller sent a valid token
    let userId: number | undefined = req.user?.userId;
    if (!userId) {
      const token = extractTokenFromRequest(req);
      if (token) {
        try {
          userId = verifyJwtToken(token).userId;
        } catch {
          // Proceed as anonymous enquiry
        }
      }
    }

    const enquiry = await enquiryService.createEnquiry(
      validated,
      userId,
      validated.customerName
    );

    res.status(201).json({
      success: true,
      message: "Your enquiry has been submitted successfully. Our team will reach out shortly.",
      data: enquiry,
    });
  } catch (error) {
    handleError(error, res, next);
  }
}

/**
 * GET /api/enquiries/my
 * Customer's own enquiries & support tickets
 */
export async function getMyEnquiries(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new AppError("Authentication required.", 401);
    }
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const result = await enquiryService.getMyEnquiries(userId, page, limit);

    res.status(200).json({
      success: true,
      data: result.enquiries,
      pagination: result.pagination,
    });
  } catch (error) {
    handleError(error, res, next);
  }
}

/**
 * GET /api/enquiries/assigned
 * Agent's assigned enquiries (or admin's view)
 */
export async function getAssignedEnquiries(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = enquiryQuerySchema.parse(req.query);
    const userId = req.user?.userId;
    const role = (req.user?.role || "").toUpperCase();
    const restrictToAgentId = role === "AGENT" ? userId : undefined;

    const result = await enquiryService.getAllEnquiries(query, restrictToAgentId);
    res.status(200).json({
      success: true,
      data: result.enquiries,
      stats: result.stats,
      pagination: result.pagination,
    });
  } catch (error) {
    handleError(error, res, next);
  }
}

/**
 * GET /api/enquiries
 * Admin-only listing of all enquiries
 */
export async function getAllEnquiries(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = enquiryQuerySchema.parse(req.query);
    const result = await enquiryService.getAllEnquiries(query);

    res.status(200).json({
      success: true,
      data: result.enquiries,
      stats: result.stats,
      pagination: result.pagination,
    });
  } catch (error) {
    handleError(error, res, next);
  }
}

/**
 * GET /api/enquiries/:id
 */
export async function getEnquiryById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!id || isNaN(id)) {
      throw new AppError("Invalid enquiry ID.", 400);
    }
    const enquiry = await enquiryService.getEnquiryById(
      id,
      req.user?.role || "",
      req.user?.userId || 0
    );
    res.status(200).json({
      success: true,
      data: enquiry,
    });
  } catch (error) {
    handleError(error, res, next);
  }
}

/**
 * PATCH /api/enquiries/:id/assign
 * Admin-only agent assignment
 */
export async function assignEnquiry(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!id || isNaN(id)) {
      throw new AppError("Invalid enquiry ID.", 400);
    }
    const validated = assignEnquirySchema.parse(req.body);
    const updated = await enquiryService.assignEnquiry(
      id,
      validated,
      req.user?.userId || 0,
      req.user?.email || "Admin"
    );
    res.status(200).json({
      success: true,
      message: "Enquiry assigned successfully.",
      data: updated,
    });
  } catch (error) {
    handleError(error, res, next);
  }
}

/**
 * PATCH /api/enquiries/:id
 * Admin or assigned Agent updates status, notes, follow-up date
 */
export async function updateEnquiry(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!id || isNaN(id)) {
      throw new AppError("Invalid enquiry ID.", 400);
    }
    const validated = updateEnquirySchema.parse(req.body);
    const updated = await enquiryService.updateEnquiry(
      id,
      validated,
      req.user?.userId || 0,
      req.user?.email || "Staff",
      req.user?.role || ""
    );
    res.status(200).json({
      success: true,
      message: "Enquiry updated successfully.",
      data: updated,
    });
  } catch (error) {
    handleError(error, res, next);
  }
}

/**
 * DELETE /api/enquiries/:id
 */
export async function deleteEnquiry(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!id || isNaN(id)) {
      throw new AppError("Invalid enquiry ID.", 400);
    }
    const result = await enquiryService.deleteEnquiry(id);
    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    handleError(error, res, next);
  }
}
