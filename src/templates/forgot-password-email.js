"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getForgotPasswordEmailTemplate = getForgotPasswordEmailTemplate;
function getForgotPasswordEmailTemplate(name, resetUrl) {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Reset Your RS Holidays Password</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b; }
    .container { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 16px rgba(15,23,42,0.08); border: 1px solid #e2e8f0; }
    .header { background: linear-gradient(135deg, #e11d48 0%, #be123c 100%); padding: 32px 28px; text-align: center; color: #ffffff; }
    .header h1 { margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
    .content { padding: 32px 28px; line-height: 1.6; }
    .btn-container { text-align: center; margin: 32px 0; }
    .btn { background: #e11d48; color: #ffffff !important; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 15px; display: inline-block; box-shadow: 0 4px 12px rgba(225,29,72,0.3); }
    .btn:hover { background: #be123c; }
    .footer { font-size: 13px; color: #64748b; border-top: 1px solid #f1f5f9; padding: 20px 28px; text-align: center; background: #f8fafc; }
    .url-fallback { word-break: break-all; font-size: 12px; color: #475569; margin-top: 24px; background: #f1f5f9; padding: 14px; border-radius: 6px; border: 1px solid #e2e8f0; }
    .security-note { background: #fff1f2; border-left: 4px solid #e11d48; padding: 12px 16px; border-radius: 4px; font-size: 13px; color: #9f1239; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Password Reset Request</h1>
    </div>
    <div class="content">
      <p>Hello <strong>${name}</strong>,</p>
      <p>We received a request to reset the password for your RS Holidays account.</p>
      <p>Click the button below to choose a new password:</p>
      <div class="btn-container">
        <a href="${resetUrl}" class="btn" target="_blank" rel="noopener noreferrer">Reset Password</a>
      </div>
      <p>This password reset link is single-use and will expire in <strong>1 hour</strong>.</p>
      <div class="security-note">
        <strong>Security Notice:</strong> If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged and your account stays secure.
      </div>
      <div class="url-fallback">
        <p style="margin: 0 0 6px 0; font-weight: 600;">Button not working? Copy and paste this link into your browser:</p>
        <a href="${resetUrl}" style="color: #e11d48;">${resetUrl}</a>
      </div>
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} RS Holidays. All rights reserved.
    </div>
  </div>
</body>
</html>
  `.trim();
    const text = `
Hello ${name},

We received a request to reset the password for your RS Holidays account.

Visit the link below to set a new password:
${resetUrl}

This link will expire in 1 hour.
If you did not make this request, please ignore this email. Your password will not change.

RS Holidays Team
  `.trim();
    return { html, text };
}
//# sourceMappingURL=forgot-password-email.js.map