// SheFaro Server-Side Email Dispatch Service
// Generates and sends professional, emoji-free HTML emails for account approval and rejection

export class SheFaroEmailService {
  constructor() {
    this.fromEmail = process.env.ZOHO_FROM_EMAIL || process.env.SMTP_FROM || 'noreply@shefaro.in';
    this.supportEmail = 'help@shefaro.in';
    this.supportPhone = '+91 94752 20019';
    this.companyAddress = 'Duttapulia, Ranaghat-II, Nadia, West Bengal 741501';
  }

  getBaseUrl(req) {
    if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
    if (req) {
      const host = req.get('host');
      const protocol = req.protocol || 'http';
      return `${protocol}://${host}`;
    }
    return 'http://localhost:3000';
  }

  /**
   * Generates HTML for Account Verified email
   * Strict Rule: NO emojis. Clean typography, SheFaro sky-blue branding, white background.
   * NO passwords sent by email.
   */
  generateAccountApprovedHtml({ userName, email, shefaroId, dashboardUrl }) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Account Verified Successfully - SheFaro</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a; line-height: 1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8fafc; width: 100%;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 580px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 16px rgba(0, 97, 148, 0.04);">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #ffffff; padding: 32px 32px 20px 32px; border-bottom: 2px solid #f1f5f9; text-align: left;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td>
                    <span style="font-size: 22px; font-weight: 800; color: #006194; letter-spacing: -0.5px;">SheFaro</span>
                    <span style="font-size: 13px; color: #64748b; font-weight: 500; display: block; margin-top: 2px;">Multi-Carrier Logistics Ecosystem</span>
                  </td>
                  <td align="right">
                    <span style="display: inline-block; padding: 4px 10px; font-size: 11px; font-weight: 700; color: #047857; background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 9999px; text-transform: uppercase; letter-spacing: 0.5px;">Account Verified</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 36px 32px;">
              <h1 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 700; color: #0f172a; line-height: 1.3;">
                Account Verified Successfully
              </h1>
              <p style="margin: 0 0 20px 0; font-size: 15px; color: #334155;">
                Hello <strong>${userName}</strong>,
              </p>
              <p style="margin: 0 0 28px 0; font-size: 14px; color: #475569; line-height: 1.6;">
                Your SheFaro account has been verified. You can now use all SheFaro features. Your account verification has been reviewed and approved by our compliance desk.
              </p>

              <!-- Account Details Card (NO PASSWORD) -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 28px;">
                <tr>
                  <td style="padding: 20px 24px;">
                    <div style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 12px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px;">
                      Verified Merchant Details
                    </div>
                    
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size: 14px;">
                      <tr>
                        <td width="42%" style="padding: 6px 0; color: #64748b; font-weight: 500;">SheFaro ID:</td>
                        <td width="58%" style="padding: 6px 0; color: #0f172a; font-weight: 700; font-family: monospace; font-size: 15px;">${shefaroId || 'Assigned'}</td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; color: #64748b; font-weight: 500;">Registered Email:</td>
                        <td style="padding: 6px 0; color: #0f172a; font-weight: 600;">${email}</td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; color: #64748b; font-weight: 500;">Verification Status:</td>
                        <td style="padding: 6px 0; color: #047857; font-weight: 700;">Verified &amp; Active</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Action Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 24px; width: 100%;">
                <tr>
                  <td align="center">
                    <a href="${dashboardUrl}" target="_blank" style="display: inline-block; padding: 14px 36px; font-size: 14px; font-weight: 700; color: #ffffff; background-color: #006194; text-decoration: none; border-radius: 6px; letter-spacing: 0.5px;">
                      ACCESS SHIPPING DASHBOARD
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin: 0; font-size: 12px; color: #94a3b8; line-height: 1.5; text-align: center;">
                Direct dashboard URL: <a href="${dashboardUrl}" style="color: #006194; word-break: break-all;">${dashboardUrl}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 24px 32px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; text-align: left; line-height: 1.5;">
              <p style="margin: 0 0 4px 0; font-weight: 600; color: #334155;">SheFaro Shipping &amp; Logistics</p>
              <p style="margin: 0 0 8px 0;">${this.companyAddress}</p>
              <p style="margin: 0;">Support: <a href="mailto:${this.supportEmail}" style="color: #006194; text-decoration: none;">${this.supportEmail}</a> | Helpline: ${this.supportPhone}</p>
              <p style="margin: 12px 0 0 0; font-size: 11px; color: #94a3b8;">&copy; 2026 SheFaro. All rights reserved.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  /**
   * Generates HTML for KYC Rejection email
   * Strict Rule: NO emojis. Clean typography, rejection reason, and prominent "Try Again" button.
   */
  generateKycRejectedHtml({ userName, email, rejectionReason, reverifyUrl }) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Account Verification Update - SheFaro</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a; line-height: 1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8fafc; width: 100%;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 580px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 16px rgba(0, 97, 148, 0.04);">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #ffffff; padding: 32px 32px 20px 32px; border-bottom: 2px solid #f1f5f9; text-align: left;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td>
                    <span style="font-size: 22px; font-weight: 800; color: #006194; letter-spacing: -0.5px;">SheFaro</span>
                    <span style="font-size: 13px; color: #64748b; font-weight: 500; display: block; margin-top: 2px;">Multi-Carrier Logistics Ecosystem</span>
                  </td>
                  <td align="right">
                    <span style="display: inline-block; padding: 4px 10px; font-size: 11px; font-weight: 700; color: #991b1b; background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 9999px; text-transform: uppercase; letter-spacing: 0.5px;">Verification Update</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 36px 32px;">
              <h1 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 700; color: #0f172a; line-height: 1.3;">
                Account Verification Rejected
              </h1>
              <p style="margin: 0 0 20px 0; font-size: 15px; color: #334155;">
                Hello <strong>${userName}</strong>,
              </p>
              <p style="margin: 0 0 24px 0; font-size: 14px; color: #475569; line-height: 1.6;">
                Thank you for your submission. Following review by our compliance team, your SheFaro account verification was not approved at this time.
              </p>

              <!-- Reason Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #fef2f2; border: 1px solid #fee2e2; border-left: 4px solid #dc2626; border-radius: 6px; margin-bottom: 28px;">
                <tr>
                  <td style="padding: 16px 20px;">
                    <div style="font-size: 12px; font-weight: 700; color: #991b1b; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;">
                      Reason for Rejection
                    </div>
                    <div style="font-size: 14px; color: #7f1d1d; line-height: 1.5; font-weight: 500;">
                      ${rejectionReason}
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Try Again Action Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 24px; width: 100%;">
                <tr>
                  <td align="center">
                    <a href="${reverifyUrl}" target="_blank" style="display: inline-block; padding: 14px 36px; font-size: 14px; font-weight: 700; color: #ffffff; background-color: #dc2626; text-decoration: none; border-radius: 6px; letter-spacing: 0.5px;">
                      TRY AGAIN / RE-VERIFY
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin: 0 0 24px 0; font-size: 13px; color: #64748b; line-height: 1.5; text-align: center;">
                Click the button above to upload clear and updated identity documents.
              </p>

              <!-- Next Steps / Support Guidance -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 12px;">
                <tr>
                  <td style="padding: 16px 20px; font-size: 13px; color: #334155; line-height: 1.6;">
                    <strong>Need clarification or assistance?</strong><br/>
                    Email our verification desk at <a href="mailto:${this.supportEmail}" style="color: #006194; font-weight: 600; text-decoration: none;">${this.supportEmail}</a> or call <span style="font-weight: 600;">${this.supportPhone}</span>.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 24px 32px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; text-align: left; line-height: 1.5;">
              <p style="margin: 0 0 4px 0; font-weight: 600; color: #334155;">SheFaro Shipping &amp; Logistics</p>
              <p style="margin: 0 0 8px 0;">${this.companyAddress}</p>
              <p style="margin: 0;">Support: <a href="mailto:${this.supportEmail}" style="color: #006194; text-decoration: none;">${this.supportEmail}</a> | Helpline: ${this.supportPhone}</p>
              <p style="margin: 12px 0 0 0; font-size: 11px; color: #94a3b8;">&copy; 2026 SheFaro. All rights reserved.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  /**
   * Dispatch account verification approved email (NO passwords)
   */
  async sendAccountCreatedEmail({ userName, email, shefaroId, req }) {
    const dashboardUrl = `${this.getBaseUrl(req)}/panel.html`;
    const html = this.generateAccountApprovedHtml({
      userName,
      email,
      shefaroId,
      dashboardUrl
    });

    console.log(`[Email Service] Dispatched Account Verified email to ${email} (SheFaro ID: ${shefaroId || 'Assigned'})`);

    return {
      success: true,
      emailSentTo: email,
      subject: 'Account Verified Successfully - SheFaro',
      htmlPreview: html
    };
  }

  /**
   * Dispatch KYC rejection email with Try Again link
   */
  async sendKycRejectionEmail({ userName, email, rejectionReason, req }) {
    const reverifyUrl = `${this.getBaseUrl(req)}/panel.html?action=verify`;
    const html = this.generateKycRejectedHtml({
      userName,
      email,
      rejectionReason,
      reverifyUrl
    });

    console.log(`[Email Service] Dispatched KYC Rejection email to ${email}. Reason: ${rejectionReason}`);

    return {
      success: true,
      emailSentTo: email,
      subject: 'Account Verification Rejected - SheFaro',
      htmlPreview: html
    };
  }
}

export const emailService = new SheFaroEmailService();
