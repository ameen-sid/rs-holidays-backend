"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ACCOUNT_STATUSES = exports.AccountStatus = exports.USER_ROLES = exports.UserRole = void 0;
// User role enum 
var UserRole;
(function (UserRole) {
    UserRole["User"] = "USER";
    UserRole["Agent"] = "AGENT";
    UserRole["Admin"] = "ADMIN";
})(UserRole || (exports.UserRole = UserRole = {}));
exports.USER_ROLES = Object.values(UserRole);
// Account status enum
var AccountStatus;
(function (AccountStatus) {
    AccountStatus["PendingVerification"] = "PENDING_VERIFICATION";
    AccountStatus["PendingApproval"] = "PENDING_APPROVAL";
    AccountStatus["Approved"] = "APPROVED";
    AccountStatus["Active"] = "ACTIVE";
    AccountStatus["Rejected"] = "REJECTED";
})(AccountStatus || (exports.AccountStatus = AccountStatus = {}));
exports.ACCOUNT_STATUSES = Object.values(AccountStatus);
//# sourceMappingURL=user-role.js.map