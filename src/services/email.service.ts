import nodemailer, { Transporter } from "nodemailer";
import { config } from "../configs";
import { getUserVerificationEmailTemplate } from "../templates/user-verification-email";
import { getAgentApprovalRequestEmailTemplate } from "../templates/agent-approval-email";
import { getWelcomeEmailTemplate } from "../templates/welcome-email";

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export class EmailService {
  private transporter: Transporter | null = null;
  private isConfigured: boolean = false;

  constructor() {
    this.initTransporter();
  }

  private initTransporter(): void {
    if (config.SMTP_HOST && config.SMTP_USER && config.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: config.SMTP_HOST,
        port: config.SMTP_PORT,
        secure: config.SMTP_PORT === 465,
        auth: {
          user: config.SMTP_USER,
          pass: config.SMTP_PASS,
        },
      });
      this.isConfigured = true;
    } else {
      this.isConfigured = false;
      console.warn(
        "[EmailService] SMTP credentials not fully configured in environment variables. Outbound emails will log to console in development."
      );
    }
  }

  /**
   * Internal method to dispatch email via Nodemailer
   */
  async sendEmail(options: SendMailOptions): Promise<boolean> {
    if (!this.isConfigured || !this.transporter) {
      console.warn(
        `[EmailService:DEV_MODE] Email to <${options.to}> not dispatched because SMTP is not configured. Subject: "${options.subject}"`
      );
      return false;
    }

    try {
      await this.transporter.sendMail({
        from: config.SMTP_FROM,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      });
      return true;
    } catch (error) {
      console.error(`[EmailService] Failed to send email to ${options.to}:`, error);
      throw error;
    }
  }

  /**
   * Send verification email to normal user
   */
  async sendUserVerificationEmail(to: string, name: string, rawToken: string): Promise<boolean> {
    const encodedToken = encodeURIComponent(rawToken);
    const verificationUrl = `${config.FRONTEND_URL}/verify-email?token=${encodedToken}`;
    const { html, text } = getUserVerificationEmailTemplate(name, verificationUrl);

    return this.sendEmail({
      to,
      subject: "Verify Your Email Address - RS Backend",
      html,
      text,
    });
  }

  /**
   * Send notification to admin for new agent approval request
   */
  async sendAgentApprovalRequestEmail(
    agentName: string,
    agentEmail: string,
    registeredAt: Date
  ): Promise<boolean> {
    const adminDashboardUrl = `${config.FRONTEND_URL}/admin/agents`;
    const { html, text } = getAgentApprovalRequestEmailTemplate(
      agentName,
      agentEmail,
      registeredAt,
      adminDashboardUrl
    );

    return this.sendEmail({
      to: config.ADMIN_EMAIL,
      subject: `New Agent Application Pending Approval: ${agentName}`,
      html,
      text,
    });
  }

  /**
   * Send welcome email to user upon email verification
   */
  async sendWelcomeEmail(to: string, name: string): Promise<boolean> {
    const { html, text } = getWelcomeEmailTemplate(name);

    return this.sendEmail({
      to,
      subject: "Welcome to RS Backend - Account Verified!",
      html,
      text,
    });
  }
}

export const emailService = new EmailService();
