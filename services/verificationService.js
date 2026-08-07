/**
 * Verification Service
 * Handles certificate validity checks and auditing verification requests.
 */

const { db } = require('../config/firebase');

/**
 * Verify a certificate by verification code.
 */
const verifyCertificate = async (verificationCode) => {
  if (!verificationCode) throw new Error('Verification code is required.');

  const snap = await db.collection('certificates')
    .where('verificationCode', '==', verificationCode)
    .limit(1)
    .get();

  if (snap.empty) return null;
  return snap.docs[0].data();
};

/**
 * Log verification access check.
 */
const logVerification = async (certificateId, metadata = {}) => {
  const logRef = db.collection('certificateVerifications');
  const verificationId = logRef.doc().id;

  const logEntry = {
    verificationId,
    certificateId,
    verifiedAt: new Date(),
    ipAddress: metadata.ipAddress || 'unknown',
    browser: metadata.browser || 'unknown'
  };

  await logRef.doc(verificationId).set(logEntry);
  return logEntry;
};

/**
 * Check if a certificate is revoked.
 */
const isCertificateRevoked = async (certificateId) => {
  const doc = await db.collection('certificates').doc(certificateId).get();
  if (!doc.exists) return true;
  return doc.data().status === 'revoked';
};

module.exports = {
  verifyCertificate,
  logVerification,
  isCertificateRevoked
};
