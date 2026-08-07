/**
 * Analytics Module Integration Tests
 * Validates real-time performance aggregations, Chart.js structure maps,
 * and Excel CSV downloads.
 */

const { db } = require('../config/firebase');
const analyticsService = require('../services/analyticsService');
const chartService = require('../services/chartService');
const exportService = require('../services/exportService');

async function runTests() {
  console.log('--- STARTING PLATFORM ANALYTICS INTEGRATION TESTS ---');

  const testUserId = 'test_analytics_student_123';

  try {
    // 1. Clean up old test data
    console.log('Cleaning up old test documents...');
    await db.collection('users').doc(testUserId).delete();
    await db.collection('userProgress').doc(testUserId).delete();
    await db.collection('achievements').doc(testUserId).delete();
    console.log('✔ Cleanup complete.');

    // 2. Pre-create a mock student with progress
    const mockUser = {
      uid: testUserId,
      fullName: 'David Green',
      email: 'david.green@analyticstest.com',
      role: 'student',
      school: 'Eco Academy',
      class: 'Class 10A',
      createdAt: new Date()
    };
    await db.collection('users').doc(testUserId).set(mockUser);

    const mockProgress = {
      userId: testUserId,
      fullName: 'David Green',
      school: 'Eco Academy',
      class: 'Class 10A',
      totalXp: 450,
      level: 3,
      currentStreak: 4,
      highestStreak: 4,
      lastLoginDate: new Date()
    };
    await db.collection('userProgress').doc(testUserId).set(mockProgress);

    const mockAchievements = {
      userId: testUserId,
      quizzesCount: 2,
      challengesCount: 3,
      badgesCount: 5,
      xpCount: 450
    };
    await db.collection('achievements').doc(testUserId).set(mockAchievements);
    console.log('✔ Mock student analytics progress seeded.');

    // 3. Test Student Analytics Service
    console.log('Testing Analytics Service aggregations...');
    const stats = await analyticsService.getStudentAnalytics(testUserId);
    console.log('Aggregated Level:', stats.level);
    console.log('Aggregated XP:', stats.totalXp);
    console.log('Aggregated Completed Challenges:', stats.challengesCompleted);

    if (stats.level !== 3 || stats.totalXp !== 450 || stats.challengesCompleted !== 3) {
      throw new Error('Analytics aggregation calculations mismatch.');
    }
    console.log('✔ Analytics service assertions passed.');

    // 4. Test Chart Dataset Formats
    console.log('Testing Chart Service dataset mapping...');
    const mockHistory = [
      { quizId: 'q1', percentage: 90, date: '2026-08-01' },
      { quizId: 'q2', percentage: 100, date: '2026-08-03' }
    ];

    const chartDataset = chartService.formatStudentQuizScores(mockHistory);
    console.log('Chart Labels list:', chartDataset.labels);
    console.log('Chart Data points:', chartDataset.datasets[0].data);

    if (chartDataset.labels.length !== 2 || chartDataset.datasets[0].data[1] !== 100) {
      throw new Error('Chart dataset formatting mismatch.');
    }
    console.log('✔ Chart dataset formatting assertions passed.');

    // 5. Test Excel CSV Format
    console.log('Testing CSV Export conversion...');
    const headers = ['FullName', 'Level', 'XP'];
    const rows = [
      ['David Green', 'Level 3', '450 XP'],
      ['Jane Blue, Eco Expert', 'Level 4', '500 XP']
    ];

    const csvContent = exportService.convertToCSV(headers, rows);
    console.log('Generated CSV content previews:\n', csvContent.substring(0, 100));

    // Confirm presence of BOM header prefix (\uFEFF)
    if (!csvContent.startsWith('\uFEFF')) {
      throw new Error('BOM header missing from CSV. Excel compatibility failed.');
    }
    if (!csvContent.includes('"Jane Blue, Eco Expert"')) {
      throw new Error('CSV escaping logic for commas failed.');
    }
    console.log('✔ CSV Export Excel compatibility assertions passed.');

    // 6. Cleanup
    console.log('Cleaning up mock test documents...');
    await db.collection('users').doc(testUserId).delete();
    await db.collection('userProgress').doc(testUserId).delete();
    await db.collection('achievements').doc(testUserId).delete();
    console.log('✔ Cleanup complete.');

    console.log('--- ALL PLATFORM ANALYTICS TESTS PASSED SUCCESSFULLY! ---');
  } catch (error) {
    console.error('❌ INTEGRATION TEST FAILED:', error);
    process.exit(1);
  }
}

runTests();
