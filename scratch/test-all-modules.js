/**
 * Master Platform Integration Verification Script
 * Audits database schemas, checks AI Gemini connections, and verifies
 * Events, Carbon Footprints tracker, and Forums pipelines.
 */

const { db } = require('../config/firebase');
const eventService = require('../services/eventService');
const trackerService = require('../services/trackerService');
const certificateService = require('../services/certificateService');
const forumService = require('../services/forumService');
const aiService = require('../services/aiService');

const STUDENT_UID = 'hTBOrBQPmZXXrBP8GGZLUKko8v03';
const TEACHER_UID = '4lq5FYy1OYPCmzGoNaqZmM8qcwj2';

async function runAllTests() {
  console.log('--- STARTING PLATFORM MASTER AUDIT & E2E RUNNER ---');

  try {
    // 1. Verify AI Gemini Integration
    console.log('\n[1/5] Testing Google Gemini AI Service...');
    const prompt = 'Explain what carbon offsetting is in 1 sentence.';
    const aiResponse = await aiService.generateResponse(prompt);
    console.log('Gemini response:', aiResponse);
    if (!aiResponse || aiResponse.length < 5) {
      throw new Error('Gemini API returned an invalid response.');
    }
    console.log('✔ Gemini AI connection successful.');

    // 2. Verify Forum Services
    console.log('\n[2/5] Testing Community Forum Service...');
    const post = await forumService.createPost({
      title: 'Protecting local water bodies',
      content: 'Discussion on saving our local freshwater streams from urban waste runoff.',
      authorId: STUDENT_UID,
      authorName: 'Test Student',
      authorRole: 'student',
      tags: ['Water', 'Conservation']
    });
    console.log('Created Post ID:', post.postId);
    
    // Add comment
    const comment = await forumService.addComment({
      postId: post.postId,
      authorId: TEACHER_UID,
      authorName: 'Test Teacher',
      authorRole: 'teacher',
      content: 'Excellent initiative. We should conduct a clean-up campaign.'
    });
    console.log('Created Comment ID:', comment.commentId);

    // Clean up post
    await db.collection('forumPosts').doc(post.postId).delete();
    console.log('✔ Forum pipeline successful.');

    // 3. Verify Events & Campaigns Module
    console.log('\n[3/5] Testing Event Registrations & Certificate triggers...');
    const event = await eventService.createEvent({
      title: 'Recycling Seminar 2026',
      description: 'Interactive workshop demonstrating plastic repurposing ideas.',
      category: 'Workshop',
      venue: 'Chemistry Hall',
      mode: 'In-Person',
      startDate: new Date(),
      endDate: new Date(Date.now() + 3600000),
      registrationDeadline: new Date(Date.now() + 1800000),
      maxParticipants: 10
    }, TEACHER_UID);

    console.log('Scheduled Event ID:', event.eventId);
    await eventService.registerForEvent(event.eventId, STUDENT_UID);
    await eventService.checkAttendance(event.eventId, STUDENT_UID);

    // Clean up
    await db.collection('events').doc(event.eventId).delete();
    const regs = await db.collection('eventRegistrations').where('eventId', '==', event.eventId).get();
    for (const doc of regs.docs) {
      await doc.ref.delete();
    }
    console.log('✔ Events module pipeline successful.');

    // 4. Verify Sustainability Carbon Tracker
    console.log('\n[4/5] Testing Carbon Calculator & daily log offsets...');
    const log = await trackerService.logEcoActivity(STUDENT_UID, {
      distanceKm: '8',
      transportMethod: 'walking',
      electricitySavedKwh: '4',
      waterSavedLitres: '50',
      treesPlanted: '1',
      plasticRecycledItems: '10'
    }, {
      fullName: 'Test Student',
      institution: 'Eco Academy Test',
      class: '10-A'
    });

    console.log('Logged carbon saved (kg):', log.carbonSavedKg);
    console.log('Eco Score:', log.ecoScore);

    // Clean up
    await db.collection('ecoLogs').doc(log.logId).delete();
    console.log('✔ Carbon tracker calculations successful.');

    // 5. Verify Certificates Generation
    console.log('\n[5/5] Testing PDF & QR generation...');
    const cert = await certificateService.generateCertificate(
      STUDENT_UID,
      'Test Student',
      'student@test.com',
      'Quiz Excellence Master Certificate',
      'Earned for achieving a perfect 100% score on the climate change quiz.',
      'quiz'
    );
    console.log('Issued Certificate Serial:', cert.certificateNumber);

    // Clean up
    await db.collection('certificates').doc(cert.certificateId).delete();
    console.log('✔ Certificate files stream successful.');

    console.log('\n--- ALL MODULE TESTS PASSED CONDITIONALLY ---');
  } catch (error) {
    console.error('\n❌ INTEGRATION RUNNER CRASHED:', error);
    process.exit(1);
  }
}

runAllTests().then(() => process.exit(0));
