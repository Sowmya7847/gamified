/**
 * Sustainability Tracker Controller
 * Handles student carbon logging calculations, eco goals updates,
 * monthly report downloads, and campus carbon rankings.
 */

const trackerService = require('../services/trackerService');
const { db } = require('../config/firebase');

// GET /tracker - Student Tracker main dashboard
exports.getTracker = async (req, res) => {
  const userId = req.userDoc.uid;
  try {
    const logs = await trackerService.getUserLogs(userId);
    const goals = await trackerService.getUserGoals(userId);

    // Calculate aggregated carbon stats
    let totalCarbonSaved = 0;
    let totalTreesPlanted = 0;
    let totalPlasticRecycled = 0;

    logs.forEach(l => {
      totalCarbonSaved += l.carbonSavedKg;
      totalTreesPlanted += l.treesPlanted;
      totalPlasticRecycled += l.plasticRecycledItems;
    });

    res.render('tracker', {
      title: 'Study Tracker - NCERT LMS',
      userDoc: req.userDoc,
      logs,
      goals,
      totalCarbonSaved: parseFloat(totalCarbonSaved.toFixed(2)),
      totalTreesPlanted,
      totalPlasticRecycled,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error loading sustainability tracker:', error);
    res.redirect('/student/dashboard?error=Failed+to+load+tracker.');
  }
};

// GET /tracker/log - Renders daily log form
exports.dailyLogView = (req, res) => {
  res.render('daily-log', {
    title: 'Log Activity',
    userDoc: req.userDoc,
    error: req.query.error || null
  });
};

// POST /tracker/log - Log new sustainability activity
exports.postLogEcoActivity = async (req, res) => {
  const userId = req.userDoc.uid;
  try {
    await trackerService.logEcoActivity(userId, req.body, req.userDoc);
    res.redirect('/tracker?success=Eco+activity+logged+successfully+and+30+XP+awarded!');
  } catch (error) {
    console.error('Logging eco activity failed:', error);
    res.redirect('/tracker/log?error=Failed+to+log+eco+activity.');
  }
};

// GET /tracker/carbon-calculator - Interactive calculator view
exports.carbonCalculatorView = (req, res) => {
  res.render('carbon-calculator', {
    title: 'Carbon Footprint Calculator',
    userDoc: req.userDoc
  });
};

// GET /tracker/goals - Goals checklist view
exports.goalsView = async (req, res) => {
  const userId = req.userDoc.uid;
  try {
    const goals = await trackerService.getUserGoals(userId);
    res.render('goals', {
      title: 'My Goals - NCERT LMS',
      userDoc: req.userDoc,
      goals,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error loading goals:', error);
    res.redirect('/tracker?error=Failed+to+load+goals.');
  }
};

// POST /tracker/goals/create - Define new sustainability goals
exports.postCreateGoal = async (req, res) => {
  const userId = req.userDoc.uid;
  const { title, targetValue, unit } = req.body;

  try {
    const goalRef = db.collection('sustainabilityGoals');
    const goalId = goalRef.doc().id;

    await goalRef.doc(goalId).set({
      goalId,
      userId,
      title,
      targetValue: parseFloat(targetValue) || 100,
      currentValue: 0,
      unit: unit || 'kg CO2',
      status: 'active', // active, completed
      createdAt: new Date()
    });

    res.redirect('/tracker/goals?success=Sustainability+goal+defined+successfully.');
  } catch (error) {
    console.error('Failed to create goal:', error);
    res.redirect('/tracker/goals?error=Failed+to+create+goal.');
  }
};

// GET /tracker/reports - Carbon monthly offset charts
exports.reportsView = async (req, res) => {
  const userId = req.userDoc.uid;
  const year = new Date().getFullYear();
  const month = new Date().getMonth() + 1; // Current month

  try {
    const report = await trackerService.generateMonthlyReport(userId, year, month);
    res.render('reports', {
      title: 'Sustainability Reports & Monthly Summaries',
      userDoc: req.userDoc,
      report
    });
  } catch (error) {
    console.error('Error loading report:', error);
    res.redirect('/tracker?error=Failed+to+compile+reports.');
  }
};

// GET /tracker/institution - School aggregates comparisons
exports.institutionDashboardView = async (req, res) => {
  try {
    const snap = await db.collection('institutionReports').get();
    const reports = snap.docs.map(doc => doc.data());

    res.render('institution-dashboard', {
      title: 'Campus Sustainability Rankings',
      userDoc: req.userDoc,
      reports
    });
  } catch (error) {
    console.error('Error loading institution rankings:', error);
    res.redirect('/tracker?error=Failed+to+load+institution+rankings.');
  }
};
