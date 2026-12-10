import { Request, Response, NextFunction } from "express";
import { PackageService } from "../services/package.service";
export declare class PackageController {
    private readonly packageService;
    constructor(packageService?: PackageService);
    /**
     * POST /api/packages
     */
    createPackage: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET /api/packages
     */
    getAllPackages: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET /api/packages/luxury
     */
    getLuxuryPackages: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET /api/packages/domestic
     */
    getDomesticPackages: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET /api/packages/devine
     */
    getDevinePackages: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET /api/packages/romantic
     */
    getRomanticPackages: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET /api/packages/heritage
     */
    getHeritagePackages: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET /api/packages/:id
     */
    getPackageById: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * PUT /api/packages/:id
     */
    updatePackage: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * DELETE /api/packages/:id
     */
    deletePackage: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    private handleError;
}
export declare const packageController: PackageController;
export declare const createPackage: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getAllPackages: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getLuxuryPackages: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getDomesticPackages: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getDevinePackages: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getRomanticPackages: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getHeritagePackages: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getPackageById: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const updatePackage: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const deletePackage: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export default packageController;
//# sourceMappingURL=package.controller.d.ts.map