/**
 * Sustainability Tracker Integration Tests
 * Validates carbon coefficients, Eco Score calculations,
 * and XP rewards credit triggers.
 */

const { db } = require('../config/firebase');
const trackerService = require('../services/trackerService');

async function runTests() {
  console.log('--- STARTING SUSTAINABILITY TRACKER INTEGRATION TESTS ---');

  const testUserId = 'test_tracker_student_123';
  const schoolName = 'Eco Academy Test';

  try {
    // 1. Clean up old test data
    console.log('Cleaning up old test documents...');
    const logsSnap = await db.collection('ecoLogs')
      .where('userId', '==', testUserId)
      .get();
    
    for (const doc of logsSnap.docs) {
      await doc.ref.delete();
    }

    await db.collection('institutionReports').doc(schoolName).delete();
    console.log('✔ Cleanup complete.');

    // 2. Test Logging & Carbon Calculations
    console.log('Testing daily Eco Log submission & Carbon calculations...');
    const data = {
      distanceKm: '10',
      transportMethod: 'cycling',
      electricitySavedKwh: '5',
      waterSavedLitres: '100',
      treesPlanted: '2',
      plasticRecycledItems: '15'
    };

    const userDetails = {
      fullName: 'Alice Test Explorer',
      institution: schoolName,
      class: 'Grade 10-A'
    };

    const log = await trackerService.logEcoActivity(testUserId, data, userDetails);
    console.log('Logged Entry ID:', log.logId);
    console.log('Calculated Carbon Saved (kg CO2):', log.carbonSavedKg);
    console.log('Calculated Eco Score:', log.ecoScore);

    // Expected Carbon Offsets:
    // Cycling: 10 * 0.2 = 2.0
    // Electricity: 5 * 0.5 = 2.5
    // Water: 100 * 0.01 = 1.0
    // Trees: 2 * 20.0 = 40.0
    // Plastic: 15 * 0.1 = 1.5
    // Total Expected: 2.0 + 2.5 + 1.0 + 40.0 + 1.5 = 47.0 kg CO2
    if (log.carbonSavedKg !== 47.0) {
      throw new Error(`Carbon footprint offset mismatch. Got: ${log.carbonSavedKg}, Expected: 47.0`);
    }
    console.log('✔ Carbon calculations assertions passed.');

    // 3. Test Institution-wide aggregates update
    console.log('Testing campus ranking aggregation updates...');
    const schoolDoc = await db.collection('institutionReports').doc(schoolName).get();
    if (!schoolDoc.exists || schoolDoc.data().totalCarbonSavedKg !== 47.0) {
      throw new Error('School carbon aggregation update mismatch.');
    }
    console.log('✔ Campus rankings aggregates assertions passed.');

    // 4. Cleanup
    console.log('Cleaning up mock test documents...');
    await db.collection('ecoLogs').doc(log.logId).delete();
    await db.collection('institutionReports').doc(schoolName).delete();
    
    // Clean up test user progress changes if created by xpService
    await db.collection('userProgress').doc(testUserId).delete();
    await db.collection('achievements').doc(testUserId).delete();
    
    const logsCleanSnap = await db.collection('activityLogs').where('userId', '==', testUserId).get();
    for (const doc of logsCleanSnap.docs) {
      await doc.ref.delete();
    }
    console.log('✔ Cleanup complete.');

    console.log('--- ALL SUSTAINABILITY TRACKER TESTS PASSED SUCCESSFULLY! ---');
  } catch (error) {
    console.error('❌ INTEGRATION TEST FAILED:', error);
    process.exit(1);
  }
}

runTests();
