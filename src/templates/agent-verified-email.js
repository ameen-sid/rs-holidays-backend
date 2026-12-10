"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAgentVerifiedEmailTemplate = getAgentVerifiedEmailTemplate;
function getAgentVerifiedEmailTemplate(agentName, loginUrl) {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Agent Account Approved - RS Holidays</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b; }
    .container { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 16px rgba(15,23,42,0.08); border: 1px solid #e2e8f0; }
    .header { background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); padding: 32px 28px; text-align: center; color: #ffffff; }
    .header h1 { margin: 0; font-size: 22px; font-weight: 700; }
    .content { padding: 32px 28px; line-height: 1.6; }
    .btn-container { text-align: center; margin: 32px 0; }
    .btn { background: #2563eb; color: #ffffff !important; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 700; display: inline-block; }
    .footer { font-size: 13px; color: #64748b; border-top: 1px solid #f1f5f9; padding: 20px 28px; text-align: center; background: #f8fafc; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Agent Account Approved 🎉</h1>
    </div>
    <div class="content">
      <p>Hello <strong>${agentName}</strong>,</p>
      <p>Congratulations! Your RS Holidays partner agent account has been reviewed and verified by the administrator.</p>
      <p>You now have full access to the RS Holidays Agent Portal to manage package bookings, track clients, and view partner commissions.</p>
      <div class="btn-container">
        <a href="${loginUrl}" class="btn" target="_blank" rel="noopener noreferrer">Log in to Agent Portal</a>
      </div>
      <p>Thank you for partnering with RS Holidays!</p>
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} RS Holidays. All rights reserved.
    </div>
  </div>
</body>
</html>
  `.trim();
    const text = `
Hello ${agentName},

Congratulations! Your RS Holidays partner agent account has been reviewed and verified by our administrator.

You can now log in to the Agent Portal:
${loginUrl}

RS Holidays Team
  `.trim();
    return { html, text };
}
//# sourceMappingURL=agent-verified-email.js.map