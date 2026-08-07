/**
 * QR Code Service
 * Generates and uploads verification QR images to Firebase Storage.
 */

const QRCode = require('qrcode');
const { bucket } = require('../config/firebase');

/**
 * Generate verification QR Code and save to Storage.
 * @param {string} certificateId - Target certificate ID.
 * @param {string} verificationUrl - Lookup verification link.
 * @returns {Promise<string>} Download URL.
 */
const generateQrCode = async (certificateId, verificationUrl) => {
  if (!certificateId || !verificationUrl) {
    throw new Error('Certificate ID and verification URL are required.');
  }

  try {
    console.log(`Generating QR code for certificate ${certificateId}...`);
    const qrBuffer = await QRCode.toBuffer(verificationUrl, {
      errorCorrectionLevel: 'H',
      type: 'png',
      margin: 1,
      width: 250
    });

    const destination = `certificates/qr/${certificateId}.png`;
    const file = bucket.file(destination);

    await file.save(qrBuffer, {
      contentType: 'image/png',
      resumable: false
    });

    return `https://storage.googleapis.com/${bucket.name}/${destination}`;
  } catch (error) {
    if (error.message.includes('bucket does not exist') || error.code === 404) {
      console.warn('⚠️ WARNING: Firebase Storage bucket is not enabled/initialized in the console yet.');
      console.warn('Falling back to a live QR Code generation API link to allow full testing without crash failures.');
      return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(verificationUrl)}`;
    }
    throw error;
  }
};

module.exports = {
  generateQrCode
};
