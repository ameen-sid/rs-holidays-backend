"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailService = exports.EmailService = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const configs_1 = require("../configs");
const user_verification_email_1 = require("../templates/user-verification-email");
const agent_approval_email_1 = require("../templates/agent-approval-email");
const welcome_email_1 = require("../templates/welcome-email");
const forgot_password_email_1 = require("../templates/forgot-password-email");
const password_reset_success_email_1 = require("../templates/password-reset-success-email");
const agent_verified_email_1 = require("../templates/agent-verified-email");
class EmailService {
    transporter = null;
    isConfigured = false;
    constructor() {
        this.initTransporter();
    }
    initTransporter() {
        if (configs_1.config.SMTP_HOST && configs_1.config.SMTP_USER && configs_1.config.SMTP_PASS) {
            this.transporter = nodemailer_1.default.createTransport({
                host: configs_1.config.SMTP_HOST,
                port: configs_1.config.SMTP_PORT,
                secure: configs_1.config.SMTP_PORT === 465,
                auth: {
                    user: configs_1.config.SMTP_USER,
                    pass: configs_1.config.SMTP_PASS,
                },
            });
            this.isConfigured = true;
        }
        else {
            this.isConfigured = false;
            console.warn("[EmailService] SMTP credentials not fully configured in environment variables. Outbound emails will log to console in development.");
        }
    }
    /**
     * Internal method to dispatch email via Nodemailer
     */
    async sendEmail(options) {
        if (!this.isConfigured || !this.transporter) {
            console.warn(`[EmailService:DEV_MODE] Email to <${options.to}> not dispatched because SMTP is not configured. Subject: "${options.subject}"`);
            return false;
        }
        try {
            await this.transporter.sendMail({
                from: configs_1.config.SMTP_FROM,
                to: options.to,
                subject: options.subject,
                html: options.html,
                text: options.text,
            });
            return true;
        }
        catch (error) {
            console.error(`[EmailService] Failed to send email to ${options.to}:`, error);
            throw error;
        }
    }
    /**
     * Send verification email to normal user
     */
    async sendUserVerificationEmail(to, name, rawToken) {
        const encodedToken = encodeURIComponent(rawToken);
        const verificationUrl = `${configs_1.config.FRONTEND_URL}/verify-email?token=${encodedToken}`;
        const { html, text } = (0, user_verification_email_1.getUserVerificationEmailTemplate)(name, verificationUrl);
        return this.sendEmail({
            to,
            subject: "Verify Your Email Address - RS Holidays",
            html,
            text,
        });
    }
    /**
     * Send notification to admin for new agent approval request
     */
    async sendAgentApprovalRequestEmail(agentName, agentEmail, registeredAt) {
        const adminDashboardUrl = `${configs_1.config.FRONTEND_URL}/admin/users`;
        const { html, text } = (0, agent_approval_email_1.getAgentApprovalRequestEmailTemplate)(agentName, agentEmail, registeredAt, adminDashboardUrl);
        return this.sendEmail({
            to: configs_1.config.ADMIN_EMAIL,
            subject: `New Agent Application Pending Approval: ${agentName}`,
            html,
            text,
        });
    }
    /**
     * Send welcome email to user upon email verification
     */
    async sendWelcomeEmail(to, name) {
        const { html, text } = (0, welcome_email_1.getWelcomeEmailTemplate)(name);
        return this.sendEmail({
            to,
            subject: "Welcome to RS Holidays - Account Verified!",
            html,
            text,
        });
    }
    /**
     * Send forgot password email with reset link
     */
    async sendForgotPasswordEmail(to, name, rawToken) {
        const encodedToken = encodeURIComponent(rawToken);
        const resetUrl = `${configs_1.config.FRONTEND_URL}/reset-password?token=${encodedToken}`;
        const { html, text } = (0, forgot_password_email_1.getForgotPasswordEmailTemplate)(name, resetUrl);
        return this.sendEmail({
            to,
            subject: "Reset Your RS Holidays Password",
            html,
            text,
        });
    }
    /**
     * Send password reset success email
     */
    async sendPasswordResetSuccessEmail(to, name) {
        const { html, text } = (0, password_reset_success_email_1.getPasswordResetSuccessEmailTemplate)(name);
        return this.sendEmail({
            to,
            subject: "Your RS Holidays Password Has Been Changed",
            html,
            text,
        });
    }
    /**
     * Send agent approval confirmation email
     */
    async sendAgentVerifiedEmail(to, name) {
        const loginUrl = `${configs_1.config.FRONTEND_URL}/login`;
        const { html, text } = (0, agent_verified_email_1.getAgentVerifiedEmailTemplate)(name, loginUrl);
        return this.sendEmail({
            to,
            subject: "Your RS Holidays Agent Account Has Been Approved!",
            html,
            text,
        });
    }
}
exports.EmailService = EmailService;
exports.emailService = new EmailService();
//# sourceMappingURL=email.service.js.map