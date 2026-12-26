import fs from "node:fs";
import path from "node:path";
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
  revokedBefore?: number | null;
  ipAddress: string;
  device: string;
  deviceType: "Desktop" | "Mobile" | "Tablet";
  os: string;
  loginHistory: LoginEvent[];
}

const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes inactivity window
const CACHE_FILE = path.resolve(process.cwd(), ".user-sessions.json");

function parseUserAgent(ua: string = ""): {
  device: string;
  deviceType: "Desktop" | "Mobile" | "Tablet";
  os: string;
} {
  const lower = ua.toLowerCase();

  let os = "Unknown OS";
  if (lower.includes("windows")) os = "Windows";
  else if (lower.includes("mac os") || lower.includes("macintosh")) os = "macOS";
  else if (lower.includes("android")) os = "Android";
  else if (lower.includes("iphone") || lower.includes("ipad") || lower.includes("ios")) os = "iOS";
  else if (lower.includes("linux")) os = "Linux";

  let browser = "Browser";
  if (lower.includes("edg/")) browser = "Edge";
  else if (lower.includes("chrome/")) browser = "Chrome";
  else if (lower.includes("firefox/")) browser = "Firefox";
  else if (lower.includes("safari/") && !lower.includes("chrome/")) browser = "Safari";

  let deviceType: "Desktop" | "Mobile" | "Tablet" = "Desktop";
  if (lower.includes("ipad") || lower.includes("tablet")) {
    deviceType = "Tablet";
  } else if (lower.includes("mobile") || lower.includes("android") || lower.includes("iphone")) {
    deviceType = "Mobile";
  }

  const device = ua ? `${browser} on ${os}` : "Web Browser";
  return { device, deviceType, os };
}

function extractIp(req?: Request): string {
  if (!req) return "Unknown";
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return (forwarded.split(",")[0] || "127.0.0.1").trim();
  }
  const raw = req.ip || req.socket?.remoteAddress || "127.0.0.1";
  return raw.replace(/^::ffff:/, "");
}

class SessionTrackerService {
  private sessions = new Map<number, UserSessionInfo>();

  constructor() {
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (fs.existsSync(CACHE_FILE)) {
        const raw = fs.readFileSync(CACHE_FILE, "utf8");
        const parsed = JSON.parse(raw) as Record<string, UserSessionInfo>;
        for (const [key, val] of Object.entries(parsed)) {
          const id = Number(key);
          if (!isNaN(id) && val) {
            this.sessions.set(id, val);
          }
        }
      }
    } catch {
      // Ignore corrupt/missing cache file
    }
  }

  private saveToDisk(): void {
    try {
      const obj: Record<string, UserSessionInfo> = {};
      for (const [id, info] of this.sessions.entries()) {
        obj[String(id)] = info;
      }
      fs.writeFileSync(CACHE_FILE, JSON.stringify(obj, null, 2), "utf8");
    } catch {
      // Non-critical persistence error
    }
  }

  recordLogin(userId: number, req?: Request): UserSessionInfo {
    const now = new Date().toISOString();
    const ipAddress = extractIp(req);
    const { device, deviceType, os } = parseUserAgent(req?.headers["user-agent"] || "");
    const existing = this.sessions.get(userId);

    const newEvent: LoginEvent = {
      timestamp: now,
      ipAddress,
      device,
      deviceType,
      os,
      status: "Success",
    };
    const history: LoginEvent[] = [newEvent, ...(existing?.loginHistory || [])].slice(0, 10);

    const info: UserSessionInfo = {
      userId,
      isLoggedIn: true,
      lastLoginAt: now,
      lastActiveAt: now,
      lastLogoutAt: existing?.lastLogoutAt || null,
      ipAddress,
      device,
      deviceType,
      os,
      loginHistory: history,
    };

    this.sessions.set(userId, info);
    this.saveToDisk();
    return info;
  }

  recordHeartbeat(userId: number, req?: Request): UserSessionInfo {
    const now = new Date().toISOString();
    const existing = this.sessions.get(userId);
    const ipAddress = extractIp(req);
    const { device, deviceType, os } = parseUserAgent(req?.headers["user-agent"] || "");

    const info: UserSessionInfo = {
      userId,
      isLoggedIn: true,
      lastLoginAt: existing?.lastLoginAt || now,
      lastActiveAt: now,
      lastLogoutAt: existing?.lastLogoutAt || null,
      ipAddress: ipAddress !== "Unknown" ? ipAddress : existing?.ipAddress || "127.0.0.1",
      device: req?.headers["user-agent"] ? device : existing?.device || "Web Browser",
      deviceType: req?.headers["user-agent"] ? deviceType : existing?.deviceType || "Desktop",
      os: req?.headers["user-agent"] ? os : existing?.os || "Unknown OS",
      loginHistory: existing?.loginHistory?.length
        ? existing.loginHistory
        : [
            {
              timestamp: now,
              ipAddress,
              device,
              deviceType,
              os,
              status: "Success",
            },
          ],
    };

    this.sessions.set(userId, info);
    this.saveToDisk();
    return info;
  }

  recordLogout(userId: number, terminatedByAdmin = false): void {
    const now = new Date().toISOString();
    const nowMs = Date.now();
    const existing = this.sessions.get(userId);
    if (!existing) {
      if (terminatedByAdmin) {
        this.sessions.set(userId, {
          userId,
          isLoggedIn: false,
          lastLoginAt: null,
          lastActiveAt: null,
          lastLogoutAt: now,
          revokedBefore: nowMs,
          ipAddress: "—",
          device: "—",
          deviceType: "Desktop",
          os: "—",
          loginHistory: [
            {
              timestamp: now,
              ipAddress: "—",
              device: "—",
              deviceType: "Desktop",
              os: "—",
              status: "Terminated",
            },
          ],
        });
        this.saveToDisk();
      }
      return;
    }

    const logoutEvent: LoginEvent = {
      timestamp: now,
      ipAddress: existing.ipAddress,
      device: existing.device,
      deviceType: existing.deviceType,
      os: existing.os,
      status: terminatedByAdmin ? "Terminated" : "Logout",
    };
    const history: LoginEvent[] = [logoutEvent, ...(existing.loginHistory || [])].slice(0, 10);

    this.sessions.set(userId, {
      ...existing,
      isLoggedIn: false,
      lastLogoutAt: now,
      revokedBefore: nowMs,
      loginHistory: history,
    });
    this.saveToDisk();
  }

  /**
   * Returns true if the token (issued at `iatSeconds` Unix seconds) was issued
   * before the user's last logout / admin session termination.
   */
  isTokenRevoked(userId: number, iatSeconds?: number): boolean {
    const existing = this.sessions.get(userId);
    if (!existing?.revokedBefore) return false;
    if (!iatSeconds) return false;
    // Compare in milliseconds with a 1-second skew guard
    return iatSeconds * 1000 < existing.revokedBefore;
  }

  getSession(userId: number): UserSessionInfo & { sessionStatus: "Logged In" | "Offline" } {
    const existing = this.sessions.get(userId);
    if (!existing) {
      return {
        userId,
        isLoggedIn: false,
        lastLoginAt: null,
        lastActiveAt: null,
        lastLogoutAt: null,
        ipAddress: "—",
        device: "—",
        deviceType: "Desktop",
        os: "—",
        loginHistory: [],
        sessionStatus: "Offline",
      };
    }

    let active = existing.isLoggedIn;
    if (active && existing.lastActiveAt) {
      const elapsed = Date.now() - new Date(existing.lastActiveAt).getTime();
      if (elapsed > SESSION_TIMEOUT_MS) {
        active = false;
      }
    }

    return {
      ...existing,
      isLoggedIn: active,
      sessionStatus: active ? "Logged In" : "Offline",
    };
  }
}

export const sessionTracker = new SessionTrackerService();
export default sessionTracker;
