import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../database/prisma";
import { requireAdmin } from "../middlewares/auth.middleware";
import { enquiryRateLimiter } from "../middlewares/security.middleware";

const router = Router();

const subscribeSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(255),
});

// POST /api/newsletter/subscribe
router.post(
  "/subscribe",
  enquiryRateLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email } = subscribeSchema.parse(req.body);
      const normalized = email.toLowerCase();

      const subscriber = await prisma.newsletterSubscriber.upsert({
        where: { email: normalized },
        update: { isActive: true },
        create: { email: normalized, isActive: true },
      });

      res.status(201).json({
        success: true,
        message: "Thank you for subscribing to RS Holidays updates!",
        data: { id: subscriber.id, email: subscriber.email },
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          success: false,
          message: error.issues[0]?.message || "Please enter a valid email address",
        });
        return;
      }
      next(error);
    }
  }
);

// GET /api/newsletter (Admin only)
router.get("/", requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const [subscribers, total] = await Promise.all([
      prisma.newsletterSubscriber.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.newsletterSubscriber.count(),
    ]);

    res.status(200).json({
      success: true,
      data: subscribers,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
