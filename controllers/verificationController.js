/**
 * Verification Controller
 * Manages public lookups for digital certificates verification URLs.
 */

const verificationService = require('../services/verificationService');

// GET /verify/:verificationCode - Public Verification Portal
exports.verifyCertificate = async (req, res) => {
  const { verificationCode } = req.params;
  const ipAddress = req.ip || req.headers['x-forwarded-for'] || '127.0.0.1';
  const browser = req.headers['user-agent'] || 'unknown';

  try {
    const cert = await verificationService.verifyCertificate(verificationCode);
    
    if (!cert) {
      return res.render('certificate-verification', {
        title: 'Verification Lookup - EcoPlatform',
        success: false,
        certificate: null,
        error: 'Invalid verification code. The certificate could not be verified.'
      });
    }

    // Log the verification attempt
    await verificationService.logVerification(cert.certificateId, {
      ipAddress,
      browser
    });

    res.render('certificate-verification', {
      title: `Verify: ${cert.certificateNumber}`,
      success: true,
      certificate: cert,
      error: null
    });
  } catch (error) {
    console.error('Certificate verification error:', error);
    res.render('certificate-verification', {
      title: 'Verification Lookup - EcoPlatform',
      success: false,
      certificate: null,
      error: 'An error occurred during verification check.'
    });
  }
};
