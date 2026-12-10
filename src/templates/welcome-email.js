"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWelcomeEmailTemplate = getWelcomeEmailTemplate;
function getWelcomeEmailTemplate(name) {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Welcome to RS Backend</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f4f6f8; margin: 0; padding: 24px; color: #333; }
    .container { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.06); }
    .header { background: #10b981; padding: 28px; text-align: center; color: #ffffff; }
    .header h1 { margin: 0; font-size: 22px; font-weight: 600; }
    .content { padding: 32px 28px; line-height: 1.6; }
    .welcome-card { background: #f0fdf4; border-left: 4px solid #10b981; padding: 16px; border-radius: 4px; margin: 20px 0; }
    .footer { font-size: 13px; color: #718096; border-top: 1px solid #e2e8f0; padding: 20px 28px; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Account Verified</h1>
    </div>
    <div class="content">
      <p>Hello <strong>${name}</strong>,</p>
      <div class="welcome-card">
        <p style="margin: 0; font-weight: 600; color: #065f46;">Your email address has been successfully verified!</p>
      </div>
      <p>Welcome to RS Backend. Your account is now active and ready to use.</p>
      <p>If you have any questions or require assistance, feel free to reach out to our support team.</p>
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

Your email address has been successfully verified!
Welcome to RS Backend. Your account is now active and ready to use.

If you have any questions, feel free to contact support.
  `.trim();
    return { html, text };
}
//# sourceMappingURL=welcome-email.js.map