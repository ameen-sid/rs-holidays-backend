import { Request } from "express";
export interface LoginEvent {
    timestamp: string;
    ipAddress: string;
    device: string;
    deviceType: "Desktop" | "Mobile" | "Tablet";
    os: string;
    status: "Success" | "Logout" | "Terminated";
}
export interface UserSessionInfo {
    userId: number;
    isLoggedIn: boolean;
    lastLoginAt: string | null;
    lastActiveAt: string | null;
    lastLogoutAt: string | null;
    ipAddress: string;
    device: string;
    deviceType: "Desktop" | "Mobile" | "Tablet";
    os: string;
    loginHistory: LoginEvent[];
}
declare class SessionTrackerService {
    private sessions;
    constructor();
    private loadFromDisk;
    private saveToDisk;
    recordLogin(userId: number, req?: Request): UserSessionInfo;
    recordHeartbeat(userId: number, req?: Request): UserSessionInfo;
    recordLogout(userId: number, terminatedByAdmin?: boolean): void;
    getSession(userId: number): UserSessionInfo & {
        sessionStatus: "Logged In" | "Offline";
    };
}
export declare const sessionTracker: SessionTrackerService;
export default sessionTracker;
//# sourceMappingURL=sessionTracker.service.d.ts.map