// User role enum 
export enum UserRole {
  User = "USER",
  Agent = "AGENT",
  Admin = "ADMIN",
}

export const USER_ROLES = Object.values(UserRole);

// Account status enum
export enum AccountStatus {
  PendingVerification = "PENDING_VERIFICATION",
  PendingApproval = "PENDING_APPROVAL",
  Approved = "APPROVED",
  Active = "ACTIVE",
  Rejected = "REJECTED",
}

export const ACCOUNT_STATUSES = Object.values(AccountStatus);