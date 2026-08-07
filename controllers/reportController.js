/**
 * Report Controller
 * Handles EJS report views compiling, generating on-the-fly summary PDFs,
 * and setting headers to stream files to clients.
 */

const { db } = require('../config/firebase');
const reportServiceImpl = require('../services/reportService');
const progressService = require('../services/progressService');
const pdfService = require('../services/pdfService');

// Get student printable report view
exports.getStudentReport = async (req, res) => {
  const studentId = req.userDoc.uid;
  try {
    const reportData = await reportServiceImpl.generateStudentReport(studentId);
    
    res.render('student/report', {
      title: 'My Progress Report - EcoPlatform',
      userDoc: req.userDoc,
      stats: reportData.stats,
      certificates: reportData.certificates
    });
  } catch (error) {
    console.error('Error compiling student report page:', error);
    res.redirect('/student/dashboard?error=Failed+to+load+report.');
  }
};

// Download dynamic Student Progress summary PDF
exports.downloadStudentReport = async (req, res) => {
  const studentId = req.userDoc.uid;
  try {
    const stats = await progressService.getStudentStats(studentId);
    
    console.log('Generating dynamic student report PDF buffer...');
    const pdfBuffer = await pdfService.generateProgressReportPdf(req.userDoc, stats);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="progress_${studentId}.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Error exporting student report PDF:', error);
    res.redirect('/student/report?error=Failed+to+generate+PDF+report.');
  }
};

// Render Teacher reports overview
exports.getTeacherReports = async (req, res) => {
  const school = req.userDoc.school || 'Eco Academy';
  const className = req.userDoc.class || 'Default Class';

  try {
    const reportData = await reportServiceImpl.generateClassReport(school, className);

    res.render('teacher/reports', {
      title: 'Class Performance Reports - EcoPlatform',
      userDoc: req.userDoc,
      progress: reportData.progress,
      students: reportData.students,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Teacher reports dashboard load error:', error);
    res.redirect('/teacher/dashboard?error=Failed+to+load+reports+dashboard.');
  }
};

// Download Class Roster progress report PDF
exports.downloadClassReport = async (req, res) => {
  const school = req.userDoc.school || 'Eco Academy';
  const className = req.userDoc.class || 'Default Class';

  try {
    const reportData = await reportServiceImpl.generateClassReport(school, className);
    
    // We can draw a simple layout using pdfkit
    const doc = new PDFDocument({ margin: 40 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    
    const pdfBuffer = await new Promise((resolve, reject) => {
      const PDFDocument = require('pdfkit');
      const doc = new PDFDocument({ margin: 50 });
      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      // Title
      doc.font('Helvetica-Bold').fontSize(20).fillColor('#198754').text(`Class Progress Report: ${className}`, 0, 50);
      doc.font('Helvetica').fontSize(10).fillColor('#777777').text(`School: ${school} | Generated: ${new Date().toLocaleDateString()}`, 0, 75);
      doc.moveTo(0, 95).lineTo(500, 95).strokeColor('#ddd').stroke();

      // Stats
      doc.font('Helvetica-Bold').fontSize(12).fillColor('#333').text('Classroom Aggregate Stats', 0, 115);
      doc.font('Helvetica').fontSize(10);
      doc.text(`Total Students: ${reportData.progress.studentsCount}`, 10, 135);
      doc.text(`Average Completion Rate: ${reportData.progress.avgCompletionRate}%`, 10, 150);
      doc.text(`Average Quiz Percentage: ${reportData.progress.averageQuizScore}%`, 10, 165);
      doc.text(`Certificates Issued: ${reportData.progress.certificatesIssued}`, 10, 180);

      // Student Roster
      doc.font('Helvetica-Bold').fontSize(12).fillColor('#333').text('Student Performance Logs', 0, 220);
      let y = 240;
      doc.font('Helvetica-Bold').fontSize(9).fillColor('#777');
      doc.text('Name', 15, y);
      doc.text('Level', 180, y);
      doc.text('Total XP', 260, y);
      doc.moveTo(10, y + 12).lineTo(480, y + 12).strokeColor('#ddd').stroke();
      y += 20;

      doc.font('Helvetica').fontSize(9).fillColor('#333');
      reportData.students.forEach(s => {
        doc.text(s.fullName, 15, y);
        doc.text(`Level ${s.level}`, 180, y);
        doc.text(`${s.totalXp} XP`, 260, y);
        y += 18;
      });

      doc.end();
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="class_${className}_report.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Error downloading class report PDF:', error);
    res.redirect('/teacher/reports?error=Failed+to+download+class+report.');
  }
};

// Render Admin Platform reports summary
exports.getAdminReports = async (req, res) => {
  try {
    const snap = await db.collection('certificates').get();
    const certsCount = snap.size;

    const progressSnap = await db.collection('userProgress').get();
    const totalUsers = progressSnap.size;

    res.render('admin/platform-reports', {
      title: 'Platform System Audits - EcoPlatform',
      userDoc: req.userDoc,
      stats: {
        certsCount,
        totalUsers
      }
    });
  } catch (error) {
    console.error('Admin reports load error:', error);
    res.redirect('/admin/dashboard?error=Failed+to+load+system+audits.');
  }
};
