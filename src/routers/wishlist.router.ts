import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../database/prisma";
import { authenticate } from "../middlewares/auth.middleware";
import { AppError } from "../utils/helpers/app-error";

const router = Router();

const addWishlistSchema = z.object({
  packageId: z.coerce.number().int().positive("Valid package ID is required"),
});

// GET /api/wishlist — Customer's own wishlist
router.get("/", authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const items = await prisma.wishlistItem.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        package: {
          select: {
            id: true,
            packageName: true,
            state: true,
            country: true,
            fromPlace: true,
            toPlace: true,
            totalDays: true,
            totalNights: true,
            prices: true,
            ratings: true,
            images: true,
            isLuxury: true,
            isRomantic: true,
            isDomestic: true,
            isDevine: true,
            isHeritage: true,
            isActive: true,
          },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: items,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/wishlist — Add package to customer's wishlist
router.post("/", authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { packageId } = addWishlistSchema.parse(req.body);

    const pkg = await prisma.allPackages.findUnique({
      where: { id: packageId },
      select: { id: true, isActive: true },
    });
    if (!pkg) {
      throw new AppError("Package not found.", 404);
    }

    const item = await prisma.wishlistItem.upsert({
      where: {
        userId_packageId: { userId, packageId },
      },
      update: {},
      create: { userId, packageId },
      include: {
        package: {
          select: {
            id: true,
            packageName: true,
            state: true,
            toPlace: true,
            prices: true,
            totalDays: true,
            totalNights: true,
            images: true,
          },
        },
      },
    });

    res.status(201).json({
      success: true,
      message: "Package saved to your wishlist.",
      data: item,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: error.issues[0]?.message || "Invalid package ID",
      });
      return;
    }
    next(error);
  }
});

// DELETE /api/wishlist/:packageId — Remove package from customer's wishlist
router.delete(
  "/:packageId",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const packageId = Number(req.params.packageId);
      if (!packageId || isNaN(packageId)) {
        throw new AppError("Invalid package ID.", 400);
      }

      await prisma.wishlistItem.deleteMany({
        where: { userId, packageId },
      });

      res.status(200).json({
        success: true,
        message: "Removed from wishlist.",
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
