import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import multer from 'multer';
import { supabaseService } from './server/services/supabase.js';
import { cloudinaryService } from './server/services/cloudinary.js';
import { zohoMailOtp } from './server/services/zohoMailOtp.js';
import { msg91Otp } from './server/services/msg91Otp.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Multer memory storage for server-side Cloudinary document uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Serve uploaded documents safely
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve static assets from public/assets or assets directory
app.use('/assets/images', express.static(path.join(__dirname, 'assets', 'images')));
app.use('/assets/images', express.static(path.join(__dirname, 'assets', 'Images')));
app.use('/assets/Images', express.static(path.join(__dirname, 'assets', 'Images')));
app.use('/assets', express.static(path.join(__dirname, 'public', 'assets')));
app.use('/assets', express.static(path.join(__dirname, 'assets')));

// ==========================================
// API ROUTES: CONFIGURATION & HEALTH
// ==========================================
app.get('/api/config/status', (req, res) => {
  res.json({
    supabase: supabaseService.getStatus(),
    cloudinary: cloudinaryService.getStatus(),
    zoho: zohoMailOtp.getStatus(),
    msg91: msg91Otp.getStatus()
  });
});

// ==========================================
// API ROUTES: OTP INTERFACES (NO FAKE OTPS)
// ==========================================
app.post('/api/auth/send-email-otp', async (req, res) => {
  const { email } = req.body;
  const result = await zohoMailOtp.sendOtp(email);
  if (!result.success && result.configured === false) {
    return res.status(503).json(result);
  }
  res.json(result);
});

app.post('/api/auth/send-whatsapp-otp', async (req, res) => {
  const { mobileNumber } = req.body;
  const result = await msg91Otp.sendOtp(mobileNumber);
  if (!result.success && result.configured === false) {
    return res.status(503).json(result);
  }
  res.json(result);
});

// ==========================================
// API ROUTES: DOCUMENT UPLOAD (CLOUDINARY BACKEND)
// ==========================================
app.post('/api/documents/upload', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No document file uploaded.' });
    }

    const { docSide = 'front', docType = 'document' } = req.body;
    const result = await cloudinaryService.uploadDocument(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      docSide,
      docType
    );

    res.json(result);
  } catch (err) {
    console.error('Document upload error:', err);
    res.status(500).json({ success: false, error: 'Server error processing document upload.' });
  }
});

// ==========================================
// API ROUTES: REGISTRATION (FULL NAME, EMAIL, MOBILE, PASSWORD ONLY)
// ==========================================
app.post('/api/auth/register', async (req, res) => {
  try {
    const {
      fullName,
      email,
      mobileNumber,
      mobile,
      password,
      // Optional if user submitted in direct onboarding
      businessName,
      warehouseAddress,
      address,
      landmark,
      pincode,
      documentType,
      documentName,
      documentNumber,
      documentFrontUrl,
      documentBackUrl
    } = req.body;

    const userMobile = mobileNumber || mobile;

    // 1. Basic Information Validation (Only these 4 required for signup)
    if (!fullName || !email || !userMobile || !password) {
      return res.status(400).json({
        success: false,
        error: 'Full name, email, mobile number, and password are required.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters long.'
      });
    }

    // Mobile number validation: 10 digits
    const cleanMobile = (userMobile || '').trim().replace(/\D/g, '');
    if (cleanMobile.length !== 10) {
      return res.status(400).json({
        success: false,
        error: 'Invalid mobile number. Must be a 10-digit mobile number.'
      });
    }

    // Register user with Supabase Auth and initial unverified profile
    const regResult = await supabaseService.registerUser({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      mobileNumber: cleanMobile,
      password,
      documentType: documentType ? documentType.toLowerCase() : '',
      documentName: documentName || '',
      documentNumber: documentNumber || '',
      documentFrontUrl: documentFrontUrl || '',
      documentBackUrl: documentBackUrl || '',
      businessName: businessName || '',
      warehouseAddress: warehouseAddress || '',
      address: address || '',
      landmark: landmark || '',
      pincode: pincode || ''
    });

    if (!regResult.success) {
      return res.status(400).json(regResult);
    }

    res.json(regResult);
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ success: false, error: 'Internal server error processing registration.' });
  }
});

// ==========================================
// API ROUTES: DOCUMENT VERIFICATION SUBMISSION (KYC)
// ==========================================
app.post('/api/kyc/submit', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    
    // Fallback if userId passed in body
    const userId = authResult?.user?.id || req.body.userId;
    if (!userId) {
      return res.status(401).json({ success: false, error: 'User session required to submit verification documents.' });
    }

    const {
      documentType,
      documentName,
      documentNumber,
      documentFrontUrl,
      documentBackUrl
    } = req.body;

    if (!documentType || !documentNumber) {
      return res.status(400).json({
        success: false,
        error: 'Document type and document number are required.'
      });
    }

    const cleanDocNumber = documentNumber.trim().replace(/\s+/g, '');
    if (documentType.toLowerCase() === 'aadhaar') {
      const aadhaarRegex = /^\d{12}$/;
      if (!aadhaarRegex.test(cleanDocNumber)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid Aadhaar Number format. Aadhaar must be exactly 12 numeric digits.'
        });
      }
    } else if (documentType.toLowerCase() === 'pan') {
      const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
      if (!panRegex.test(cleanDocNumber.toUpperCase())) {
        return res.status(400).json({
          success: false,
          error: 'Invalid PAN Number format. PAN must match standard format (e.g., ABCDE1234F).'
        });
      }
    }

    const result = await supabaseService.submitVerificationDocuments(userId, {
      documentType: documentType.toLowerCase(),
      documentName: documentName || (documentType.toUpperCase() + ' Document'),
      documentNumber: cleanDocNumber,
      documentFrontUrl,
      documentBackUrl
    });

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.json(result);
  } catch (err) {
    console.error('KYC submit error:', err);
    res.status(500).json({ success: false, error: 'Server error processing document verification.' });
  }
});

// ==========================================
// API ROUTES: LOGIN (ALLOW UNVERIFIED & REJECTED DASHBOARD ACCESS)
// ==========================================
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required.' });
    }

    const result = await supabaseService.loginUser(email, password);

    if (!result.success) {
      return res.status(401).json(result);
    }

    res.json(result);
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, error: 'Internal server error during authentication.' });
  }
});

// ==========================================
// API ROUTES: ADMIN USER & KYC MANAGEMENT
// ==========================================

// Helper: Extract session token from Authorization header, query, cookie, or body
function extractToken(req) {
  // 1. Authorization header: Bearer <token>
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7).trim();
  }
  // 2. Custom header
  if (req.headers['x-admin-token']) {
    return req.headers['x-admin-token'];
  }
  // 3. Query param (explicit token in URL takes priority over stored cookies)
  if (req.query) {
    if (req.query.auth_token) return req.query.auth_token;
    if (req.query.token) return req.query.token;
  }
  // 4. Body param
  if (req.body && req.body.token) {
    return req.body.token;
  }
  // 5. Cookie: shefaro_token=<token>
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const cookies = cookieHeader.split(';').map(c => c.trim());
    for (const cookie of cookies) {
      if (cookie.startsWith('shefaro_token=')) {
        return decodeURIComponent(cookie.substring('shefaro_token='.length));
      }
    }
  }
  return null;
}

// 1. Get KYC requests / all user profiles
app.get(['/api/admin/kyc/requests', '/api/admin/users'], async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const users = await supabaseService.getAllProfiles();
    res.json({ success: true, users });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. Get specific user KYC details
app.get('/api/admin/kyc/:id', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const { id } = req.params;
    const users = await supabaseService.getAllProfiles();
    const user = users.find(u => u.id === id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'KYC application not found.' });
    }
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. KYC Approve
app.post(['/api/admin/kyc/approve', '/api/admin/approve-user'], async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ success: false, error: 'User ID is required.' });
    const result = await supabaseService.approveKyc(userId, req);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err) {
    console.error('Approve KYC error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. KYC Reject (Requires reason)
app.post(['/api/admin/kyc/reject', '/api/admin/reject-user'], async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const { userId, reason } = req.body;
    if (!userId) return res.status(400).json({ success: false, error: 'User ID is required.' });
    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, error: 'Rejection reason is mandatory. Please provide a reason.' });
    }
    const result = await supabaseService.rejectKyc(userId, reason, req);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err) {
    console.error('Reject KYC error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 5. Admin New Registration (Direct merchant creation)
app.post(['/api/admin/new-registration', '/api/admin/create-user'], async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }

    const {
      fullName,
      email,
      mobileNumber,
      businessName,
      address,
      warehouseAddress,
      landmark,
      pincode
    } = req.body;

    if (!fullName || !email || !mobileNumber || !businessName || !address) {
      return res.status(400).json({
        success: false,
        error: 'Full Name, Email, Mobile Number, Business Name, and Address are required.'
      });
    }

    const result = await supabaseService.adminCreateUser({
      fullName,
      email,
      mobileNumber,
      businessName,
      address,
      warehouseAddress,
      landmark,
      pincode
    }, req);

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.json(result);
  } catch (err) {
    console.error('Admin create user error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==========================================
// API ROUTES: CLIENT MANAGEMENT (ALL 6 ACTIONS)
// ==========================================

// GET /api/admin/dashboard-stats (System-wide metrics and daily breakdown)
app.get('/api/admin/dashboard-stats', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const stats = supabaseService.getSystemAdminStats();
    res.json({ success: true, ...stats });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/admin/clients (List all clients with billing mode & status)
app.get('/api/admin/clients', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const profiles = await supabaseService.getAllProfiles();
    const clients = profiles.filter(p => p.role !== 'admin').map(p => ({
      ...p,
      billing_mode: p.billing_mode || 'prepaid',
      is_deactivated: Boolean(p.is_deactivated)
    }));
    res.json({ success: true, clients });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 1. DIRECT LOGIN: Admin enters client account securely
app.post('/api/admin/clients/:id/direct-login', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const { id } = req.params;
    const result = await supabaseService.directLoginAsClient(id);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. ONE-TIME LOGIN LINK: Admin generates single-use expiring link
app.post('/api/admin/clients/:id/one-time-link', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const { id } = req.params;
    const result = await supabaseService.generateOneTimeLoginLink(id, req, authResult.user.id);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2b. ONE-TIME LOGIN LINK CONSUMER: Authenticate via single-use token
app.post('/api/auth/one-time-login', async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ success: false, error: 'Token is required' });
    const result = await supabaseService.consumeOneTimeLoginToken(token);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. PREPAID / POSTPAID BILLING MODE TOGGLE
app.post('/api/admin/clients/:id/billing-mode', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const { id } = req.params;
    const { billingMode } = req.body;
    const result = await supabaseService.toggleBillingMode(id, billingMode);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. VIEW CLIENT DETAILS & ANALYTICS (7, 30, 60, 90 days)
app.get('/api/admin/clients/:id', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const { id } = req.params;
    const period = req.query.period || 30;
    const result = await supabaseService.getClientDetailsWithAnalytics(id, period);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 5. EDIT CLIENT PROFILE (Admin only, never touches password)
app.put('/api/admin/clients/:id', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const { id } = req.params;
    const result = await supabaseService.updateClientProfile(id, req.body);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 6. DELETE / DEACTIVATE CLIENT (Safe deactivation preserving records)
app.post('/api/admin/clients/:id/deactivate', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const { id } = req.params;
    const { deactivate } = req.body;
    const result = await supabaseService.deactivateClient(id, deactivate !== false);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 7. RECORD CLIENT PAYMENT (Admin credits client ledger)
app.post('/api/admin/clients/:id/payments', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const { id } = req.params;
    const result = await supabaseService.recordPayment(id, req.body);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 7b. MANUAL ADMIN CREDIT & PAYMENT (Prepaid Wallet Credit / Postpaid Payment)
app.post('/api/admin/clients/:id/manual-credit', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const { id } = req.params;
    const result = await supabaseService.applyManualCredit(id, authResult.user.id, req.body);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 8. SHIPMENT CREATION (Validates Prepaid vs Postpaid billing mode)
app.post('/api/shipments/create', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const result = await supabaseService.createShipment(authResult.user.id, req.body);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 9. SHIPMENT DRAFTS (Pending Shipments with permanent SH + 8 digits reference ID)
app.post('/api/shipments/drafts/save', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const result = await supabaseService.saveShipmentDraft(authResult.user.id, req.body);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/shipments/drafts', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const drafts = await supabaseService.getUserShipmentDrafts(authResult.user.id);
    res.json({ success: true, drafts });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/shipments/drafts/:id/courier-options', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const result = await supabaseService.getCourierOptionsForDraft(authResult.user.id, req.params.id);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/shipments/drafts/:id/courier-options', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const result = await supabaseService.getCourierOptionsForDraft(authResult.user.id, req.params.id);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/shipments/drafts/:id/book', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const result = await supabaseService.bookShipmentDraft(authResult.user.id, req.params.id, req.body);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 10. ALL ORDERS: Get client shipments / orders
app.get('/api/shipments/my-orders', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const userId = authResult.user.id;
    let shipments = supabaseService.localShipments.filter(s => s.user_id === userId);
    res.json({ success: true, shipments });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 11. PREPAID WALLET TOP-UP: Create Request & QR
app.post('/api/wallet/topup/create', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const { amount, upiRefNumber } = req.body;
    const result = await supabaseService.createWalletTopupRequest(authResult.user.id, amount, upiRefNumber);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/wallet/topup/utr', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const { requestId, upiRefNumber } = req.body;
    const result = await supabaseService.submitTopupUtr(requestId, upiRefNumber);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/wallet/topup/my-requests', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const requests = await supabaseService.getWalletTopupRequests(authResult.user.id);
    res.json({ success: true, requests });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ADMIN: Top-Up Requests Review
app.get('/api/admin/wallet/topup-requests', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const requests = await supabaseService.getWalletTopupRequests(null);
    res.json({ success: true, requests });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/admin/wallet/topup/:id/approve', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const { notes } = req.body;
    const result = await supabaseService.approveWalletTopup(req.params.id, authResult.user.id, notes);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/admin/wallet/topup/:id/reject', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const { reason } = req.body;
    const result = await supabaseService.rejectWalletTopup(req.params.id, authResult.user.id, reason);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 12. INVOICES & BILLING
app.get('/api/invoices/my-invoices', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const invoices = await supabaseService.getUserInvoices(authResult.user.id);
    res.json({ success: true, invoices });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/invoices/create', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const { userId, totalAmount, billingCycle, shipmentIds } = req.body;
    const targetUserId = (authResult.user.role === 'admin' && userId) ? userId : authResult.user.id;
    const result = await supabaseService.createInvoice({
      userId: targetUserId,
      totalAmount,
      billingCycle,
      shipmentIds
    });
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/invoices/:id/pay', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const { amount, transactionRef } = req.body;
    const result = await supabaseService.payInvoice(req.params.id, authResult.user.id, amount, transactionRef);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/invoices/:id/pdf', async (req, res) => {
  try {
    const html = await supabaseService.generateInvoicePdfHtml(req.params.id);
    if (!html) return res.status(404).send('Invoice not found');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// 13. USER FINANCIAL SUMMARY / WALLET DETAILS
app.get('/api/user/financial-summary', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const details = await supabaseService.getClientDetailsWithAnalytics(authResult.user.id, 30);
    res.json({ success: true, ...details });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 14. TICKETS & FEEDBACK
app.post('/api/tickets/create', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const result = await supabaseService.createSupportTicket(authResult.user.id, req.body);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/tickets/my-tickets', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const tickets = await supabaseService.getUserSupportTickets(authResult.user.id);
    res.json({ success: true, tickets });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/feedback/submit', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const result = await supabaseService.submitFeedback(authResult.user.id, req.body);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Admin Feedback Review & Status Updates
app.get('/api/admin/feedback', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const result = await supabaseService.getAdminFeedbackList(req.query);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/admin/feedback/:id/status', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || authResult.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin access required.' });
    }
    const { id } = req.params;
    const result = await supabaseService.updateFeedbackStatus(id, authResult.user.id, req.body);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 15. NOTIFICATIONS
app.get('/api/notifications/my-notifications', async (req, res) => {
  try {
    const token = extractToken(req);
    const authResult = await supabaseService.verifySessionToken(token);
    if (!authResult.valid || !authResult.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session login required.' });
    }
    const notifications = supabaseService.getUserNotifications(authResult.user.id);
    res.json({ success: true, notifications });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/notifications/:id/read', async (req, res) => {
  try {
    const result = supabaseService.markNotificationRead(req.params.id);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 6. First Login: Change Temporary Password
app.post('/api/auth/change-password', async (req, res) => {
  try {
    const { userId, newPassword, confirmPassword } = req.body;
    if (!userId || !newPassword) {
      return res.status(400).json({ success: false, error: 'User ID and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, error: 'Password must be at least 6 characters long.' });
    }
    if (confirmPassword && newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, error: 'Passwords do not match.' });
    }

    const result = await supabaseService.changePassword(userId, newPassword);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==========================================
// API ROUTES: ACCESS CONTROL VERIFICATION
// ==========================================
app.get('/api/auth/verify-access', async (req, res) => {
  const target = req.query.target || 'user'; // 'user' or 'admin'
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({
      allowed: false,
      redirect: 'login.html?notice=login_required',
      error: 'Not logged in. Redirecting to login.'
    });
  }

  const result = await supabaseService.verifySessionToken(token);
  if (!result.valid || !result.user) {
    return res.status(401).json({
      allowed: false,
      redirect: 'login.html?notice=login_required',
      error: 'Invalid or expired session. Please log in again.'
    });
  }

  const user = result.user;

  // Access check: User Panel
  if (target === 'user') {
    if (user.role === 'admin') {
      // Admin accounts must not access User Panel as a normal user -> redirect to Admin Panel
      return res.status(403).json({
        allowed: false,
        redirect: 'admin.html',
        error: 'Admin accounts cannot access User Panel as a normal user. Redirecting to Admin Panel.'
      });
    }
    if (user.role === 'user') {
      // Unverified, pending, rejected, and verified users can all access the basic User Panel dashboard
      return res.json({ allowed: true, user });
    }
  }

  // Access check: Admin Panel
  if (target === 'admin') {
    if (user.role === 'user') {
      // Normal user accounts must NEVER be allowed to access Admin Panel -> redirect to User Panel
      return res.status(403).json({
        allowed: false,
        redirect: 'panel.html',
        error: 'Access denied: Normal user accounts cannot access Admin Panel. Redirecting to User Panel.'
      });
    }
    if (user.role === 'admin') {
      return res.json({ allowed: true, user });
    }
  }

  return res.status(403).json({
    allowed: false,
    redirect: 'login.html?notice=unauthorized',
    error: 'Access denied for the requested resource.'
  });
});

// Route handlers for explicit paths with server-side authorization check
app.get(['/panel', '/panel.html', '/ad/dashboard.php'], async (req, res) => {
  // If direct login token or one-time login link is present in query, serve panel.html directly
  if (req.query && (req.query.auth_token || req.query.token || req.query.otl || req.query.one_time_token)) {
    return res.sendFile(path.join(__dirname, 'panel.html'));
  }

  const token = extractToken(req);
  if (token) {
    const authResult = await supabaseService.verifySessionToken(token);
    if (authResult.valid && authResult.user) {
      if (authResult.user.role === 'admin') {
        // Redirect Admin to Admin Panel
        return res.redirect('/admin.html');
      }
      // Normal users (including unverified and rejected) are permitted into basic dashboard
    }
  }
  res.sendFile(path.join(__dirname, 'panel.html'));
});

app.get(['/admin', '/admin/dashboard', '/admin/dashboard.php', '/admin.html'], async (req, res) => {
  const token = extractToken(req);
  if (token) {
    const authResult = await supabaseService.verifySessionToken(token);
    if (authResult.valid && authResult.user) {
      if (authResult.user.role === 'user') {
        // Redirect Normal User to User Panel
        return res.redirect('/panel.html');
      }
    }
  }
  res.sendFile(path.join(__dirname, 'admin.html'));
});
app.get('/', (req, res) => {
  if (req.hostname && req.hostname.startsWith('admin.')) {
    return res.sendFile(path.join(__dirname, 'admin.html'));
  }
  if (req.hostname && req.hostname.startsWith('panel.')) {
    return res.sendFile(path.join(__dirname, 'panel.html'));
  }
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/index', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/about', (req, res) => {
  res.sendFile(path.join(__dirname, 'about.html'));
});

app.get('/tracking', (req, res) => {
  res.sendFile(path.join(__dirname, 'tracking.html'));
});

app.get('/help', (req, res) => {
  res.sendFile(path.join(__dirname, 'help.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'login.html'));
});

app.get('/signup', (req, res) => {
  res.sendFile(path.join(__dirname, 'signup.html'));
});

// Serve HTML and static files with .html extension support
app.use(express.static(__dirname, { extensions: ['html'] }));

// 404 Fallback
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, '404.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running at http://0.0.0.0:${PORT}`);
});
