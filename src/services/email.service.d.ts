export interface SendMailOptions {
    to: string;
    subject: string;
    html: string;
    text: string;
}
export declare class EmailService {
    private transporter;
    private isConfigured;
    constructor();
    private initTransporter;
    /**
     * Internal method to dispatch email via Nodemailer
     */
    sendEmail(options: SendMailOptions): Promise<boolean>;
    /**
     * Send verification email to normal user
     */
    sendUserVerificationEmail(to: string, name: string, rawToken: string): Promise<boolean>;
    /**
     * Send notification to admin for new agent approval request
     */
    sendAgentApprovalRequestEmail(agentName: string, agentEmail: string, registeredAt: Date): Promise<boolean>;
    /**
     * Send welcome email to user upon email verification
     */
    sendWelcomeEmail(to: string, name: string): Promise<boolean>;
    /**
     * Send forgot password email with reset link
     */
    sendForgotPasswordEmail(to: string, name: string, rawToken: string): Promise<boolean>;
    /**
     * Send password reset success email
     */
    sendPasswordResetSuccessEmail(to: string, name: string): Promise<boolean>;
    /**
     * Send agent approval confirmation email
     */
    sendAgentVerifiedEmail(to: string, name: string): Promise<boolean>;
}
export declare const emailService: EmailService;
//# sourceMappingURL=email.service.d.ts.map