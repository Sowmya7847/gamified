/**
 * Certificate Service
 * Co-ordinates certificate records lifecycle, dynamic pdf/qr hooks,
 * and database updates.
 */

const { db } = require('../config/firebase');
const { v4: uuidv4 } = require('uuid');
const qrService = require('./qrService');
const pdfService = require('./pdfService');

/**
 * Generate a unique incrementing certificate number.
 */
const generateCertificateNumber = async () => {
  const snap = await db.collection('certificates').get();
  const count = snap.size + 1;
  const formattedCount = String(count).padStart(6, '0');
  const year = new Date().getFullYear();
  return `ENV-${year}-${formattedCount}`;
};

/**
 * Generate and save a new Certificate.
 */
const generateCertificate = async (userId, userName, email, title, description, type, issuer = 'Gamified Environmental Education Platform') => {
  if (!userId || !userName || !title) {
    throw new Error('User ID, User Name, and Title are required.');
  }

  const certificateId = uuidv4();
  const verificationCode = uuidv4().substring(0, 8).toUpperCase();
  const verificationUrl = `http://localhost:3000/verify/${verificationCode}`;
  const certificateNumber = await generateCertificateNumber();

  // Create QR Code and PDF documents in storage
  const qrCodeUrl = await qrService.generateQrCode(certificateId, verificationUrl);
  const pdfUrl = await pdfService.generateCertificatePdf(certificateId, {
    userName,
    title,
    description,
    certificateNumber,
    issueDate: new Date(),
    verificationUrl,
    issuer
  });

  const finalCert = {
    certificateId,
    certificateNumber,
    userId,
    userName,
    email: email || '',
    title,
    description,
    type,
    issuer,
    issueDate: new Date(),
    expiryDate: null,
    verificationCode,
    verificationUrl,
    pdfUrl,
    qrCodeUrl,
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  await db.collection('certificates').doc(certificateId).set(finalCert);
  return finalCert;
};

/**
 * Issue certificate manually.
 */
const issueCertificate = async (userId, userName, email, title, description, type) => {
  return await generateCertificate(userId, userName, email, title, description, type);
};

/**
 * Retrieve pdf download URL.
 */
const downloadCertificate = async (certificateId) => {
  const doc = await db.collection('certificates').doc(certificateId).get();
  if (!doc.exists) throw new Error('Certificate not found.');
  return doc.data().pdfUrl;
};

/**
 * List certificates based on filters.
 */
const listCertificates = async (filters = {}) => {
  let query = db.collection('certificates');

  if (filters.userId) {
    query = query.where('userId', '==', filters.userId);
  }
  if (filters.type) {
    query = query.where('type', '==', filters.type);
  }
  if (filters.status) {
    query = query.where('status', '==', filters.status);
  }

  const snap = await query.get();
  return snap.docs.map(doc => doc.data());
};

/**
 * Retrieve certificate details.
 */
const getCertificate = async (certificateId) => {
  const doc = await db.collection('certificates').doc(certificateId).get();
  if (!doc.exists) return null;
  return doc.data();
};

/**
 * Revoke certificate.
 */
const revokeCertificate = async (certificateId, reason = 'Administrative revocation') => {
  await db.collection('certificates').doc(certificateId).update({
    status: 'revoked',
    revocationReason: reason,
    revokedAt: new Date(),
    updatedAt: new Date()
  });
  return { success: true };
};

module.exports = {
  generateCertificate,
  issueCertificate,
  downloadCertificate,
  listCertificates,
  getCertificate,
  revokeCertificate,
  generateCertificateNumber
};
