"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPasswordResetSuccessEmailTemplate = getPasswordResetSuccessEmailTemplate;
function getPasswordResetSuccessEmailTemplate(name) {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Password Changed Successfully</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b; }
    .container { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 16px rgba(15,23,42,0.08); border: 1px solid #e2e8f0; }
    .header { background: #16a34a; padding: 32px 28px; text-align: center; color: #ffffff; }
    .header h1 { margin: 0; font-size: 22px; font-weight: 700; }
    .content { padding: 32px 28px; line-height: 1.6; }
    .check-icon { font-size: 48px; text-align: center; margin-bottom: 16px; }
    .footer { font-size: 13px; color: #64748b; border-top: 1px solid #f1f5f9; padding: 20px 28px; text-align: center; background: #f8fafc; }
    .alert-box { background: #fff7ed; border-left: 4px solid #f97316; padding: 12px 16px; border-radius: 4px; font-size: 13px; color: #9a3412; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Password Changed</h1>
    </div>
    <div class="content">
      <div class="check-icon">✅</div>
      <p>Hello <strong>${name}</strong>,</p>
      <p>Your RS Holidays password has been changed successfully.</p>
      <p>You can now log in using your new credentials.</p>
      <div class="alert-box">
        <strong>Important:</strong> If you did not make this change, please contact RS Holidays support immediately to secure your account.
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

Your RS Holidays password has been changed successfully.
You can now log in using your new credentials.

If you did not perform this change, please contact RS Holidays support immediately.

RS Holidays Team
  `.trim();
    return { html, text };
}
//# sourceMappingURL=password-reset-success-email.js.map