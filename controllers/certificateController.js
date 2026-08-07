/**
 * Certificate Controller
 * Manages HTTP actions for certificates metadata, downloads,
 * and teacher/admin management panels.
 */

const { db } = require('../config/firebase');
const certificateService = require('../services/certificateService');

// GET /certificates - Student list of earned certificates
exports.listCertificates = async (req, res) => {
  try {
    const filters = { userId: req.userDoc.uid };
    if (req.query.type) filters.type = req.query.type;
    if (req.query.status) filters.status = req.query.status;

    const certs = await certificateService.listCertificates(filters);

    res.render('certificates', {
      title: 'My Certificates - NCERT LMS',
      userDoc: req.userDoc,
      certificates: certs,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error listing student certificates:', error);
    res.redirect('/student/dashboard?error=Failed+to+load+certificates.');
  }
};

// GET /certificates/:id - View certificate metadata detail
exports.certificateDetails = async (req, res) => {
  const certId = req.params.id;
  try {
    const cert = await certificateService.getCertificate(certId);
    if (!cert) throw new Error('Certificate not found.');

    // Protect download so only the owner or moderator can view detailed metadata
    if (cert.userId !== req.userDoc.uid && req.userDoc.role === 'student') {
      return res.redirect('/certificates?error=Unauthorized+view+request.');
    }

    res.render('certificate-details', {
      title: `${cert.title} Details`,
      userDoc: req.userDoc,
      certificate: cert
    });
  } catch (error) {
    console.error('Error showing certificate detail:', error);
    res.redirect('/certificates?error=Certificate+not+found.');
  }
};

// GET /certificates/download/:id - Download certificate PDF file
exports.downloadCertificate = async (req, res) => {
  const certId = req.params.id;
  try {
    const cert = await certificateService.getCertificate(certId);
    if (!cert) throw new Error('Certificate not found.');

    if (cert.userId !== req.userDoc.uid && req.userDoc.role === 'student') {
      return res.status(403).send('Forbidden');
    }

    res.redirect(cert.pdfUrl);
  } catch (error) {
    console.error('Download certificate error:', error);
    res.redirect('/certificates?error=Download+failed.');
  }
};

// POST /certificates/generate - Manual issuance (Teachers / Admins)
exports.generateCertificate = async (req, res) => {
  const { studentId, title, description, type } = req.body;

  if (!studentId || !title || !description || !type) {
    return res.redirect('/teacher/certificates?error=Required+fields+missing.');
  }

  try {
    // Resolve student username
    const studDoc = await db.collection('users').doc(studentId).get();
    if (!studDoc.exists) throw new Error('Student user not found.');
    const student = studDoc.data();

    await certificateService.generateCertificate(
      studentId,
      student.fullName,
      student.email,
      title,
      description,
      type
    );

    res.redirect('/teacher/certificates?success=Certificate+issued+successfully.');
  } catch (error) {
    console.error('Error generating certificate:', error);
    res.redirect('/teacher/certificates?error=Failed+to+issue+certificate.');
  }
};

// POST /certificates/revoke/:id - Revoke certificate (Admin-only)
exports.revokeCertificate = async (req, res) => {
  const certId = req.params.id;
  const { reason } = req.body;

  try {
    await certificateService.revokeCertificate(certId, reason || 'Administrative revocation');
    res.redirect('/admin/certificates?success=Certificate+revoked+successfully.');
  } catch (error) {
    console.error('Revocation error:', error);
    res.redirect('/admin/certificates?error=Revocation+failed.');
  }
};

// GET /teacher/certificates - Teacher Certificate Management Dashboard
exports.teacherCertificateManager = async (req, res) => {
  try {
    const certs = await certificateService.listCertificates();
    
    // Fetch list of students to populate manual issue dropdown
    const studentsSnap = await db.collection('users').where('role', '==', 'student').get();
    const students = studentsSnap.docs.map(doc => doc.data());

    res.render('teacher/certificate-manager', {
      title: 'Certificate Registry Manager - EcoPlatform',
      userDoc: req.userDoc,
      certificates: certs,
      students
    });
  } catch (error) {
    console.error('Error loading teacher certificate manager:', error);
    res.redirect('/teacher/dashboard?error=Failed+to+load+certificate+dashboard.');
  }
};

// GET /admin/certificates - Admin Revocation & Auditing Console
exports.adminCertificateManager = async (req, res) => {
  try {
    const certs = await certificateService.listCertificates();

    res.render('admin/certificate-manager', {
      title: 'System Certificate Audits - EcoPlatform',
      userDoc: req.userDoc,
      certificates: certs
    });
  } catch (error) {
    console.error('Error loading admin certificate console:', error);
    res.redirect('/admin/dashboard?error=Failed+to+load+certificate+audits.');
  }
};
