"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deletePackage = exports.updatePackage = exports.getPackageById = exports.getHeritagePackages = exports.getRomanticPackages = exports.getDevinePackages = exports.getDomesticPackages = exports.getLuxuryPackages = exports.getAllPackages = exports.createPackage = exports.packageController = exports.PackageController = void 0;
const zod_1 = require("zod");
const package_service_1 = require("../services/package.service");
const package_validator_1 = require("../validators/package.validator");
const app_error_1 = require("../utils/helpers/app-error");
class PackageController {
    packageService;
    constructor(packageService = package_service_1.packageService) {
        this.packageService = packageService;
    }
    /**
     * POST /api/packages
     */
    createPackage = async (req, res, next) => {
        try {
            const validatedData = package_validator_1.createPackageSchema.parse(req.body);
            const newPackage = await this.packageService.createPackage(validatedData);
            res.status(201).json({
                success: true,
                message: "Package created successfully",
                data: newPackage,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * GET /api/packages
     */
    getAllPackages = async (req, res, next) => {
        try {
            const validatedQuery = package_validator_1.packageQuerySchema.parse(req.query);
            const result = await this.packageService.getAllPackages(validatedQuery);
            res.status(200).json({
                success: true,
                data: result.packages,
                pagination: result.pagination,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * GET /api/packages/luxury
     */
    getLuxuryPackages = async (req, res, next) => {
        try {
            const validatedQuery = package_validator_1.packageQuerySchema.parse(req.query);
            const result = await this.packageService.getLuxuryPackages(validatedQuery);
            res.status(200).json({
                success: true,
                data: result.packages,
                pagination: result.pagination,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * GET /api/packages/domestic
     */
    getDomesticPackages = async (req, res, next) => {
        try {
            const validatedQuery = package_validator_1.packageQuerySchema.parse(req.query);
            const result = await this.packageService.getDomesticPackages(validatedQuery);
            res.status(200).json({
                success: true,
                data: result.packages,
                pagination: result.pagination,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * GET /api/packages/devine
     */
    getDevinePackages = async (req, res, next) => {
        try {
            const validatedQuery = package_validator_1.packageQuerySchema.parse(req.query);
            const result = await this.packageService.getDevinePackages(validatedQuery);
            res.status(200).json({
                success: true,
                data: result.packages,
                pagination: result.pagination,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * GET /api/packages/romantic
     */
    getRomanticPackages = async (req, res, next) => {
        try {
            const validatedQuery = package_validator_1.packageQuerySchema.parse(req.query);
            const result = await this.packageService.getRomanticPackages(validatedQuery);
            res.status(200).json({
                success: true,
                data: result.packages,
                pagination: result.pagination,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * GET /api/packages/heritage
     */
    getHeritagePackages = async (req, res, next) => {
        try {
            const validatedQuery = package_validator_1.packageQuerySchema.parse(req.query);
            const result = await this.packageService.getHeritagePackages(validatedQuery);
            res.status(200).json({
                success: true,
                data: result.packages,
                pagination: result.pagination,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * GET /api/packages/:id
     */
    getPackageById = async (req, res, next) => {
        try {
            const { id } = package_validator_1.packageIdParamSchema.parse(req.params);
            const pkg = await this.packageService.getPackageById(id);
            res.status(200).json({
                success: true,
                data: pkg,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * PUT /api/packages/:id
     */
    updatePackage = async (req, res, next) => {
        try {
            const { id } = package_validator_1.packageIdParamSchema.parse(req.params);
            const validatedData = package_validator_1.updatePackageSchema.parse(req.body);
            const updatedPackage = await this.packageService.updatePackage(id, validatedData);
            res.status(200).json({
                success: true,
                message: "Package updated successfully",
                data: updatedPackage,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * DELETE /api/packages/:id
     */
    deletePackage = async (req, res, next) => {
        try {
            const { id } = package_validator_1.packageIdParamSchema.parse(req.params);
            const result = await this.packageService.deletePackage(id);
            res.status(200).json({
                success: true,
                message: result.message,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    handleError(error, res, next) {
        if (error instanceof zod_1.z.ZodError) {
            res.status(400).json({
                success: false,
                message: "Validation error",
                errors: error.issues,
            });
            return;
        }
        if (error instanceof app_error_1.AppError) {
            res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
            return;
        }
        next(error);
    }
}
exports.PackageController = PackageController;
exports.packageController = new PackageController();
exports.createPackage = exports.packageController.createPackage;
exports.getAllPackages = exports.packageController.getAllPackages;
exports.getLuxuryPackages = exports.packageController.getLuxuryPackages;
exports.getDomesticPackages = exports.packageController.getDomesticPackages;
exports.getDevinePackages = exports.packageController.getDevinePackages;
exports.getRomanticPackages = exports.packageController.getRomanticPackages;
exports.getHeritagePackages = exports.packageController.getHeritagePackages;
exports.getPackageById = exports.packageController.getPackageById;
exports.updatePackage = exports.packageController.updatePackage;
exports.deletePackage = exports.packageController.deletePackage;
exports.default = exports.packageController;
//# sourceMappingURL=package.controller.js.map