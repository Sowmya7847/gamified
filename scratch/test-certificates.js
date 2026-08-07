/**
 * Certificate Module Integration Tests
 * Validates unique certificate number logic, pdf/qr Storage streams,
 * database updates, verification logs, and revocation statuses.
 */

const { db } = require('../config/firebase');
const certificateService = require('../services/certificateService');
const verificationService = require('../services/verificationService');

async function runTests() {
  console.log('--- STARTING PLATFORM CERTIFICATE INTEGRATION TESTS ---');

  const testUserId = 'test_cert_student_999';

  try {
    // 1. Clean up old test data
    console.log('Cleaning up old test documents...');
    const certsSnap = await db.collection('certificates')
      .where('userId', '==', testUserId)
      .get();
    
    for (const doc of certsSnap.docs) {
      await db.collection('certificateVerifications')
        .where('certificateId', '==', doc.id)
        .get()
        .then(snap => Promise.all(snap.docs.map(vDoc => vDoc.ref.delete())));
      await doc.ref.delete();
    }
    console.log('✔ Cleanup complete.');

    // 2. Test Certificate Number Format
    console.log('Testing Certificate Number generation...');
    const certNumber = await certificateService.generateCertificateNumber();
    console.log('Generated Certificate Number:', certNumber);
    if (!certNumber.startsWith('ENV-')) {
      throw new Error('Certificate number format mismatch.');
    }
    console.log('✔ Number format assertions passed.');

    // 3. Test PDF & QR Storage Pipelines
    console.log('Testing PDF/QR Generation & Storage uploads...');
    const testCert = await certificateService.generateCertificate(
      testUserId,
      'Bob Green Champion',
      'bob.green@certtest.com',
      'Environmental Campaign Champion',
      'Earned for outstanding leadership in community water conservation.',
      'event'
    );

    console.log('Issued Certificate ID:', testCert.certificateId);
    console.log('PDF Storage URL:', testCert.pdfUrl);
    console.log('QR Code Storage URL:', testCert.qrCodeUrl);

    if (!testCert.pdfUrl || !testCert.qrCodeUrl || testCert.status !== 'active') {
      throw new Error('Certificate generation failed to set active urls.');
    }
    console.log('✔ PDF/QR upload assertions passed.');

    // 4. Test Verification Lookup
    console.log('Testing Verification lookup checks...');
    const verifiedCert = await verificationService.verifyCertificate(testCert.verificationCode);
    console.log('Verified Certificate Title:', verifiedCert.title);
    if (verifiedCert.certificateId !== testCert.certificateId) {
      throw new Error('Verification code lookup mismatch.');
    }
    console.log('✔ Verification lookup assertions passed.');

    // 5. Test Verification Logs
    console.log('Testing Verification logs auditing...');
    const log = await verificationService.logVerification(testCert.certificateId, {
      ipAddress: '192.168.1.50',
      browser: 'Mozilla Firefox'
    });
    console.log('Created Verification Log ID:', log.verificationId);
    
    const loggedDoc = await db.collection('certificateVerifications').doc(log.verificationId).get();
    if (loggedDoc.data().ipAddress !== '192.168.1.50') {
      throw new Error('Verification log IP write mismatch.');
    }
    console.log('✔ Verification logs assertions passed.');

    // 6. Test Revocation
    console.log('Testing Certificate Revocation...');
    await certificateService.revokeCertificate(testCert.certificateId, 'Entry formatting mismatch');
    
    const isRevoked = await verificationService.isCertificateRevoked(testCert.certificateId);
    console.log('Revoked check response (isRevoked):', isRevoked);
    if (!isRevoked) {
      throw new Error('Revocation flag update failed.');
    }
    console.log('✔ Revocation assertions passed.');

    // 7. Cleanup
    console.log('Cleaning up mock test documents...');
    await db.collection('certificates').doc(testCert.certificateId).delete();
    await db.collection('certificateVerifications').doc(log.verificationId).delete();
    console.log('✔ Cleanup complete.');

    console.log('--- ALL PLATFORM CERTIFICATE TESTS PASSED SUCCESSFULLY! ---');
  } catch (error) {
    console.error('❌ INTEGRATION TEST FAILED:', error);
    process.exit(1);
  }
}

runTests();
