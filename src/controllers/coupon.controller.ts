import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import {
    DiscountService,
    discountService as defaultDiscountService,
} from "../services/coupon.service";
import {
    createCouponSchema,
    updateCouponSchema,
    couponIdParamSchema,
    validateCouponSchema,
    couponQuerySchema,
} from "../validators/coupon.validator";
import { AppError } from "../utils/helpers/app-error";

export class CouponController {
    constructor(private readonly discountService: DiscountService = defaultDiscountService) { }

    /**
     * POST /api/coupons
     * Admin creates a new discount coupon
     */
    createCoupon = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const validatedData = createCouponSchema.parse(req.body);
            const coupon = await this.discountService.createCoupon(validatedData);

            res.status(201).json({
                success: true,
                message: "Discount coupon created successfully",
                data: coupon,
            });
        } catch (error) {
            this.handleError(error, res, next);
        }
    };

    /**
     * GET /api/coupons
     */
    getAllCoupons = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const validatedQuery = couponQuerySchema.parse(req.query);
            const result = await this.discountService.getAllCoupons(validatedQuery);

            res.status(200).json({
                success: true,
                data: result.coupons,
                pagination: result.pagination,
            });
        } catch (error) {
            this.handleError(error, res, next);
        }
    };

    /**
     * GET /api/coupons/:id
     */
    getCouponById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const { id } = couponIdParamSchema.parse(req.params);
            const coupon = await this.discountService.getCouponById(id);

            res.status(200).json({
                success: true,
                data: coupon,
            });
        } catch (error) {
            this.handleError(error, res, next);
        }
    };

    /**
     * PUT /api/coupons/:id
     */
    updateCoupon = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const { id } = couponIdParamSchema.parse(req.params);
            const validatedData = updateCouponSchema.parse(req.body);
            const updated = await this.discountService.updateCoupon(id, validatedData);

            res.status(200).json({
                success: true,
                message: "Discount coupon updated successfully",
                data: updated,
            });
        } catch (error) {
            this.handleError(error, res, next);
        }
    };

    /**
     * DELETE /api/coupons/:id
     */
    deleteCoupon = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const { id } = couponIdParamSchema.parse(req.params);
            const result = await this.discountService.deleteCoupon(id);

            res.status(200).json({
                success: true,
                message: `Coupon "${result.couponCode}" deleted successfully`,
                data: result,
            });
        } catch (error) {
            this.handleError(error, res, next);
        }
    };

    /**
     * POST /api/coupons/validate
     * Validates a coupon code for a booking amount and optional package
     */
    validateCoupon = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const validatedData = validateCouponSchema.parse(req.body);
            const result = await this.discountService.validateCoupon(validatedData);

            res.status(200).json({
                success: true,
                message: "Coupon is valid",
                data: result,
            });
        } catch (error) {
            this.handleError(error, res, next);
        }
    };

    private handleError(error: any, res: Response, next: NextFunction): void {
        if (error instanceof z.ZodError) {
            res.status(400).json({
                success: false,
                message: "Validation error",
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
}

export const couponController = new CouponController();
export const createCoupon = couponController.createCoupon;
export const getAllCoupons = couponController.getAllCoupons;
export const getCouponById = couponController.getCouponById;
export const updateCoupon = couponController.updateCoupon;
export const deleteCoupon = couponController.deleteCoupon;
export const validateCoupon = couponController.validateCoupon;
export default couponController;

