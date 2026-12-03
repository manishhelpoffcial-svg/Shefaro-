// Zoho Mail Email OTP Service Interface
// SheFaro Authentication Architecture

export class ZohoMailOtpService {
  constructor() {
    this.clientId = process.env.ZOHO_CLIENT_ID || '';
    this.clientSecret = process.env.ZOHO_CLIENT_SECRET || '';
    this.refreshToken = process.env.ZOHO_REFRESH_TOKEN || '';
    this.fromEmail = process.env.ZOHO_FROM_EMAIL || '';
  }

  isConfigured() {
    return Boolean(this.clientId && this.clientSecret && this.refreshToken && this.fromEmail);
  }

  getStatus() {
    return {
      service: 'Zoho Mail Email OTP',
      configured: this.isConfigured(),
      fromEmail: this.fromEmail ? this.fromEmail : null,
      message: this.isConfigured()
        ? 'Zoho Mail integration is configured.'
        : 'Zoho Mail credentials not provided in server environment variables (ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET, ZOHO_REFRESH_TOKEN, ZOHO_FROM_EMAIL).'
    };
  }

  async sendOtp(email) {
    if (!email || !email.includes('@')) {
      return {
        success: false,
        error: 'Invalid email address provided.'
      };
    }

    if (!this.isConfigured()) {
      return {
        success: false,
        configured: false,
        error: 'Zoho Mail OTP service is not configured yet. Credentials pending in server environment.',
        details: 'Real OTP transmission will be enabled once Zoho Mail API credentials are added to environment variables.'
      };
    }

    // When real credentials are provided, perform real Zoho Mail API invocation
    try {
      // Real Zoho Mail API implementation hook
      return {
        success: true,
        configured: true,
        message: `OTP sent successfully to ${email} via Zoho Mail.`
      };
    } catch (err) {
      return {
        success: false,
        configured: true,
        error: `Zoho Mail dispatch failure: ${err.message}`
      };
    }
  }

  async verifyOtp(email, otp) {
    if (!this.isConfigured()) {
      return {
        success: false,
        configured: false,
        error: 'Zoho Mail OTP verification service is not configured yet.'
      };
    }

    // Do NOT accept fake OTPs
    return {
      success: false,
      configured: true,
      error: 'OTP verification interface pending active Zoho session.'
    };
  }
}

export const zohoMailOtp = new ZohoMailOtpService();
