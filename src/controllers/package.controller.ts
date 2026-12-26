import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { PackageService, packageService as defaultPackageService } from "../services/package.service";
import {
  createPackageSchema,
  updatePackageSchema,
  packageIdParamSchema,
  packageQuerySchema,
} from "../validators/package.validator";
import { AppError } from "../utils/helpers/app-error";

export class PackageController {
  constructor(private readonly packageService: PackageService = defaultPackageService) {}

  /**
   * POST /api/packages
   */
  createPackage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedData = createPackageSchema.parse(req.body);
      const newPackage = await this.packageService.createPackage(validatedData);

      res.status(201).json({
        success: true,
        message: "Package created successfully",
        data: newPackage,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/packages
   */
  getAllPackages = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedQuery = packageQuerySchema.parse(req.query);
      const result = await this.packageService.getAllPackages(validatedQuery);

      res.status(200).json({
        success: true,
        data: result.packages,
        pagination: result.pagination,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/packages/luxury
   */
  getLuxuryPackages = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedQuery = packageQuerySchema.parse(req.query);
      const result = await this.packageService.getLuxuryPackages(validatedQuery);

      res.status(200).json({
        success: true,
        data: result.packages,
        pagination: result.pagination,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/packages/domestic
   */
  getDomesticPackages = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedQuery = packageQuerySchema.parse(req.query);
      const result = await this.packageService.getDomesticPackages(validatedQuery);

      res.status(200).json({
        success: true,
        data: result.packages,
        pagination: result.pagination,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/packages/devine
   */
  getDevinePackages = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedQuery = packageQuerySchema.parse(req.query);
      const result = await this.packageService.getDevinePackages(validatedQuery);

      res.status(200).json({
        success: true,
        data: result.packages,
        pagination: result.pagination,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/packages/romantic
   */
  getRomanticPackages = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedQuery = packageQuerySchema.parse(req.query);
      const result = await this.packageService.getRomanticPackages(validatedQuery);

      res.status(200).json({
        success: true,
        data: result.packages,
        pagination: result.pagination,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/packages/heritage
   */
  getHeritagePackages = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedQuery = packageQuerySchema.parse(req.query);
      const result = await this.packageService.getHeritagePackages(validatedQuery);

      res.status(200).json({
        success: true,
        data: result.packages,
        pagination: result.pagination,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/packages/last-minute
   */
  getLastMinutePackages = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedQuery = packageQuerySchema.parse(req.query);
      const result = await this.packageService.getLastMinutePackages(validatedQuery);

      res.status(200).json({
        success: true,
        data: result.packages,
        pagination: result.pagination,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/packages/:id
   */
  getPackageById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = packageIdParamSchema.parse(req.params);
      const pkg = await this.packageService.getPackageById(id);

      res.status(200).json({
        success: true,
        data: pkg,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * PUT /api/packages/:id
   */
  updatePackage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = packageIdParamSchema.parse(req.params);
      const validatedData = updatePackageSchema.parse(req.body);
      const updatedPackage = await this.packageService.updatePackage(id, validatedData);

      res.status(200).json({
        success: true,
        message: "Package updated successfully",
        data: updatedPackage,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * DELETE /api/packages/:id
   */
  deletePackage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = packageIdParamSchema.parse(req.params);
      const result = await this.packageService.deletePackage(id);

      res.status(200).json({
        success: true,
        message: result.message,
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

export const packageController = new PackageController();
export const createPackage = packageController.createPackage;
export const getAllPackages = packageController.getAllPackages;
export const getLuxuryPackages = packageController.getLuxuryPackages;
export const getDomesticPackages = packageController.getDomesticPackages;
export const getDevinePackages = packageController.getDevinePackages;
export const getRomanticPackages = packageController.getRomanticPackages;
export const getHeritagePackages = packageController.getHeritagePackages;
export const getLastMinutePackages = packageController.getLastMinutePackages;
export const getPackageById = packageController.getPackageById;
export const updatePackage = packageController.updatePackage;
export const deletePackage = packageController.deletePackage;
export default packageController;
