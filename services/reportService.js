/**
 * Report Service
 * Aggregates statistics for generating platform reports and student progress exports.
 */

const { db } = require('../config/firebase');
const progressService = require('./progressService');

/**
 * Compile detailed reports of a student.
 * @param {string} studentId - Student UID.
 */
const generateStudentReport = async (studentId) => {
  const stats = await progressService.getStudentStats(studentId);

  // Fetch certificate details
  const certsSnap = await db.collection('certificates')
    .where('studentId', '==', studentId)
    .get();
  
  const certificates = certsSnap.docs.map(doc => doc.data());

  return {
    stats,
    certificates
  };
};

/**
 * Compile class aggregates reports for teachers.
 */
const generateClassReport = async (school, className) => {
  const progress = await progressService.getClassProgress(school, className);

  // Fetch class list details
  const rosterSnap = await db.collection('userProgress')
    .where('school', '==', school)
    .where('class', '==', className)
    .get();
  
  const students = rosterSnap.docs.map(doc => doc.data());

  return {
    progress,
    students
  };
};

module.exports = {
  generateStudentReport,
  generateClassReport
};
