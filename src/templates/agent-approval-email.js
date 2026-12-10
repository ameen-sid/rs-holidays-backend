"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAgentApprovalRequestEmailTemplate = getAgentApprovalRequestEmailTemplate;
function getAgentApprovalRequestEmailTemplate(agentName, agentEmail, registeredAt, adminDashboardUrl) {
    const formattedDate = registeredAt.toUTCString();
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>New Agent Application Pending Approval</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f4f6f8; margin: 0; padding: 24px; color: #333; }
    .container { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.06); }
    .header { background: #d97706; padding: 28px; text-align: center; color: #ffffff; }
    .header h1 { margin: 0; font-size: 22px; font-weight: 600; }
    .content { padding: 32px 28px; line-height: 1.6; }
    .info-card { background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; padding: 18px; margin: 20px 0; }
    .info-row { margin: 8px 0; }
    .info-label { font-weight: 600; color: #92400e; width: 140px; display: inline-block; }
    .btn-container { text-align: center; margin: 32px 0; }
    .btn { background: #d97706; color: #ffffff !important; padding: 14px 28px; border-radius: 6px; text-decoration: none; font-weight: 600; display: inline-block; }
    .footer { font-size: 13px; color: #718096; border-top: 1px solid #e2e8f0; padding: 20px 28px; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>New Agent Application</h1>
    </div>
    <div class="content">
      <p>Hello Administrator,</p>
      <p>A new partner has submitted an agent application and requires your review and approval before their account can be verified and activated.</p>
      
      <div class="info-card">
        <div class="info-row"><span class="info-label">Agent Name:</span> <strong>${agentName}</strong></div>
        <div class="info-row"><span class="info-label">Registered Email:</span> <strong>${agentEmail}</strong></div>
        <div class="info-row"><span class="info-label">Registration Date:</span> ${formattedDate}</div>
      </div>

      <div class="btn-container">
        <a href="${adminDashboardUrl}" class="btn" target="_blank" rel="noopener noreferrer">Review in Admin Dashboard</a>
      </div>

      <p style="font-size: 13px; color: #6b7280;">Security notice: You must be logged into an administrator account to view or approve this application.</p>
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} RS Backend Administrator Portal.
    </div>
  </div>
</body>
</html>
  `.trim();
    const text = `
Hello Administrator,

A new agent application has been submitted:
- Agent Name: ${agentName}
- Registered Email: ${agentEmail}
- Registration Date: ${formattedDate}

Please log in to the admin dashboard to review and approve or reject this application:
${adminDashboardUrl}
  `.trim();
    return { html, text };
}
//# sourceMappingURL=agent-approval-email.js.map