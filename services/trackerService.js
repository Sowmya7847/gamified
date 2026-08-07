/**
 * Sustainability Tracker Service
 * Manages daily eco logs, carbon footprint coefficients, goals,
 * and monthly institution-wide aggregates.
 */

const { db } = require('../config/firebase');
const { v4: uuidv4 } = require('uuid');
const xpService = require('./xpService');

// Offsets in kg CO2 saved
const COEFFICIENTS = {
  walking: 0.2,          // kg CO2 per km
  cycling: 0.2,          // kg CO2 per km
  publicTransport: 0.1,  // kg CO2 per km
  electricitySaved: 0.5, // kg CO2 per kWh
  waterSaved: 0.01,      // kg CO2 per litre
  treesPlanted: 20.0,    // kg CO2 per tree (yearly offset estimate)
  plasticRecycled: 0.1   // kg CO2 per item
};

/**
 * Log a daily eco activity and award XP rewards.
 */
const logEcoActivity = async (userId, data, userDetails = {}) => {
  const ecoRef = db.collection('ecoLogs');
  const logId = ecoRef.doc().id;

  const distanceKm = parseFloat(data.distanceKm) || 0;
  const transportMethod = data.transportMethod || 'car';
  
  let transportOffset = 0;
  if (transportMethod === 'walking') transportOffset = distanceKm * COEFFICIENTS.walking;
  if (transportMethod === 'cycling') transportOffset = distanceKm * COEFFICIENTS.cycling;
  if (transportMethod === 'transit') transportOffset = distanceKm * COEFFICIENTS.publicTransport;

  const electricitySavedKwh = parseFloat(data.electricitySavedKwh) || 0;
  const waterSavedLitres = parseFloat(data.waterSavedLitres) || 0;
  const treesPlanted = parseInt(data.treesPlanted) || 0;
  const plasticRecycledItems = parseInt(data.plasticRecycledItems) || 0;

  const electricityOffset = electricitySavedKwh * COEFFICIENTS.electricitySaved;
  const waterOffset = waterSavedLitres * COEFFICIENTS.waterSaved;
  const treesOffset = treesPlanted * COEFFICIENTS.treesPlanted;
  const plasticOffset = plasticRecycledItems * COEFFICIENTS.plasticRecycled;

  const carbonSavedKg = parseFloat((transportOffset + electricityOffset + waterOffset + treesOffset + plasticOffset).toFixed(2));
  
  // Eco Score: 0 to 100
  const ecoScore = Math.min(100, Math.round(
    (distanceKm * 4) + 
    (electricitySavedKwh * 8) + 
    (waterSavedLitres * 0.5) + 
    (treesPlanted * 20) + 
    (plasticRecycledItems * 3)
  ));

  const logEntry = {
    logId,
    userId,
    transportMethod,
    distanceKm,
    electricitySavedKwh,
    waterSavedLitres,
    treesPlanted,
    plasticRecycledItems,
    carbonSavedKg,
    ecoScore,
    createdAt: new Date()
  };

  await ecoRef.doc(logId).set(logEntry);

  // Award XP via existing Gamification Engine
  await xpService.awardXp(userId, 'dailyEcoLog', 30, {
    description: `Logged sustainability tracker metrics. Saved ${carbonSavedKg}kg CO2!`,
    fullName: userDetails.fullName,
    school: userDetails.institution || userDetails.school,
    class: userDetails.class
  });

  // Aggregate stats by Institution
  const school = userDetails.institution || 'Default Academy';
  const schoolRef = db.collection('institutionReports').doc(school);
  
  await db.runTransaction(async (transaction) => {
    const sDoc = await transaction.get(schoolRef);
    const defaults = {
      school,
      totalCarbonSavedKg: 0,
      totalTreesPlanted: 0,
      totalPlasticRecycled: 0,
      logsCount: 0,
      updatedAt: new Date()
    };
    const current = sDoc.exists ? { ...defaults, ...sDoc.data() } : defaults;

    current.totalCarbonSavedKg = parseFloat((current.totalCarbonSavedKg + carbonSavedKg).toFixed(2));
    current.totalTreesPlanted += treesPlanted;
    current.totalPlasticRecycled += plasticRecycledItems;
    current.logsCount += 1;
    current.updatedAt = new Date();

    transaction.set(schoolRef, current, { merge: true });
  });

  return logEntry;
};

/**
 * Retrieve logs for a specific user.
 */
const getUserLogs = async (userId) => {
  const snap = await db.collection('ecoLogs')
    .where('userId', '==', userId)
    .limit(30)
    .get();

  const logs = snap.docs.map(doc => doc.data());
  // Sort client-side to avoid composite index requirement
  logs.sort((a, b) => {
    const ta = a.createdAt?._seconds || new Date(a.createdAt || 0).getTime() / 1000;
    const tb = b.createdAt?._seconds || new Date(b.createdAt || 0).getTime() / 1000;
    return tb - ta;
  });
  return logs;
};

/**
 * Retrieve user goals.
 */
const getUserGoals = async (userId) => {
  const snap = await db.collection('sustainabilityGoals')
    .where('userId', '==', userId)
    .get();

  return snap.docs.map(doc => doc.data());
};

/**
 * Generate weekly or monthly aggregate report.
 */
const generateMonthlyReport = async (userId, year, month) => {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59);

  const snap = await db.collection('ecoLogs')
    .where('userId', '==', userId)
    .where('createdAt', '>=', start)
    .where('createdAt', '<=', end)
    .get();

  const logs = snap.docs.map(doc => doc.data());

  const totals = {
    userId,
    year,
    month,
    logsCount: logs.length,
    carbonSavedKg: 0,
    electricitySavedKwh: 0,
    waterSavedLitres: 0,
    treesPlanted: 0,
    plasticRecycledItems: 0,
    averageEcoScore: 0
  };

  if (logs.length > 0) {
    let scoreSum = 0;
    logs.forEach(l => {
      totals.carbonSavedKg += l.carbonSavedKg;
      totals.electricitySavedKwh += l.electricitySavedKwh;
      totals.waterSavedLitres += l.waterSavedLitres;
      totals.treesPlanted += l.treesPlanted;
      totals.plasticRecycledItems += l.plasticRecycledItems;
      scoreSum += l.ecoScore;
    });
    totals.carbonSavedKg = parseFloat(totals.carbonSavedKg.toFixed(2));
    totals.averageEcoScore = Math.round(scoreSum / logs.length);
  }

  const reportId = `${userId}_${year}_${month}`;
  await db.collection('monthlyReports').doc(reportId).set({
    reportId,
    ...totals,
    generatedAt: new Date()
  });

  return totals;
};

module.exports = {
  COEFFICIENTS,
  logEcoActivity,
  getUserLogs,
  getUserGoals,
  generateMonthlyReport
};
