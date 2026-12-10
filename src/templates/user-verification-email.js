"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUserVerificationEmailTemplate = getUserVerificationEmailTemplate;
function getUserVerificationEmailTemplate(name, verificationUrl) {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Verify Your Email</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f4f6f8; margin: 0; padding: 24px; color: #333; }
    .container { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.06); }
    .header { background: #1a56db; padding: 28px; text-align: center; color: #ffffff; }
    .header h1 { margin: 0; font-size: 22px; font-weight: 600; }
    .content { padding: 32px 28px; line-height: 1.6; }
    .btn-container { text-align: center; margin: 32px 0; }
    .btn { background: #1a56db; color: #ffffff !important; padding: 14px 28px; border-radius: 6px; text-decoration: none; font-weight: 600; display: inline-block; }
    .footer { font-size: 13px; color: #718096; border-top: 1px solid #e2e8f0; padding: 20px 28px; text-align: center; }
    .url-fallback { word-break: break-all; font-size: 12px; color: #4a5568; margin-top: 16px; background: #edf2f7; padding: 12px; border-radius: 4px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Email Verification</h1>
    </div>
    <div class="content">
      <p>Hello <strong>${name}</strong>,</p>
      <p>Thank you for registering. Please click the button below to verify your email address and activate your account.</p>
      <div class="btn-container">
        <a href="${verificationUrl}" class="btn" target="_blank" rel="noopener noreferrer">Verify Email Address</a>
      </div>
      <p>This verification link is single-use and will expire in 30 minutes.</p>
      <p>If you did not create this account, please ignore this email.</p>
      <div class="url-fallback">
        <p style="margin: 0 0 6px 0;">If the button above does not work, copy and paste this link into your browser:</p>
        <a href="${verificationUrl}">${verificationUrl}</a>
      </div>
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} RS Backend. All rights reserved.
    </div>
  </div>
</body>
</html>
  `.trim();
    const text = `
Hello ${name},

Thank you for registering. Please verify your email address by visiting the following link:
${verificationUrl}

This verification link will expire in 30 minutes.
If you did not create this account, please ignore this email.
  `.trim();
    return { html, text };
}
//# sourceMappingURL=user-verification-email.js.map