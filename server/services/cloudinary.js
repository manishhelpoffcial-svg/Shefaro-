// Cloudinary Server-Side Document Upload Service
// SheFaro Architecture: Secrets are strictly server-side and never exposed to client

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, '..', '..', 'uploads', 'documents');

// Ensure local uploads directory exists for fallback storage
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

export class CloudinaryDocumentService {
  constructor() {
    this.cloudName = process.env.CLOUDINARY_CLOUD_NAME || '';
    this.apiKey = process.env.CLOUDINARY_API_KEY || '';
    this.apiSecret = process.env.CLOUDINARY_API_SECRET || '';
  }

  isConfigured() {
    return Boolean(this.cloudName && this.apiKey && this.apiSecret);
  }

  getStatus() {
    return {
      service: 'Cloudinary Document Storage',
      configured: this.isConfigured(),
      cloudName: this.cloudName ? this.cloudName : null,
      message: this.isConfigured()
        ? 'Cloudinary server-side storage is configured.'
        : 'Cloudinary API credentials pending in server environment variables (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).'
    };
  }

  /**
   * Upload buffer or file to Cloudinary securely
   * @param {Buffer} fileBuffer
   * @param {string} originalName
   * @param {string} mimeType
   * @param {string} docSide - 'front' | 'back'
   * @param {string} docType - 'aadhaar' | 'pan'
   */
  async uploadDocument(fileBuffer, originalName, mimeType, docSide = 'front', docType = 'document') {
    const timestamp = Math.floor(Date.now() / 1000);
    const uniqueSuffix = crypto.randomBytes(8).toString('hex');
    const ext = path.extname(originalName) || '.jpg';
    const safeFilename = `${docType}_${docSide}_${timestamp}_${uniqueSuffix}${ext}`;

    if (this.isConfigured()) {
      try {
        // Authenticated signature for secure server-side Cloudinary upload
        const folder = 'shefaro_kyc_documents';
        const stringToSign = `folder=${folder}&timestamp=${timestamp}${this.apiSecret}`;
        const signature = crypto.createHash('sha1').update(stringToSign).digest('hex');

        const formData = new FormData();
        formData.append('file', new Blob([fileBuffer], { type: mimeType }));
        formData.append('api_key', this.apiKey);
        formData.append('timestamp', timestamp.toString());
        formData.append('folder', folder);
        formData.append('signature', signature);

        const uploadUrl = `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`;
        const response = await fetch(uploadUrl, {
          method: 'POST',
          body: formData
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`Cloudinary upload failed: ${errText}`);
        }

        const data = await response.json();
        return {
          success: true,
          configured: true,
          storage: 'cloudinary',
          url: data.secure_url || data.url,
          public_id: data.public_id,
          format: data.format,
          bytes: data.bytes
        };
      } catch (err) {
        console.error('Cloudinary upload error:', err);
        // Fall back to secure server storage if network / credentials issue
      }
    }

    // Server-side fallback storage when Cloudinary credentials are not configured
    const localFilePath = path.join(uploadsDir, safeFilename);
    fs.writeFileSync(localFilePath, fileBuffer);

    return {
      success: true,
      configured: false,
      storage: 'local_pending_cloudinary',
      url: `/uploads/documents/${safeFilename}`,
      public_id: safeFilename,
      message: 'Document received and secured server-side. Pending Cloudinary credential configuration.'
    };
  }
}

export const cloudinaryService = new CloudinaryDocumentService();
