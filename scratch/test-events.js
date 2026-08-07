/**
 * Event Module Integration Tests
 * Validates CRUD, student registration capacities, attendance,
 * and feedback ratings.
 */

const { db } = require('../config/firebase');
const eventService = require('../services/eventService');

async function runTests() {
  console.log('--- STARTING PLATFORM EVENT INTEGRATION TESTS ---');

  const testUserId = 'test_event_student_123';
  const organizerId = 'test_event_teacher_555';

  try {
    // 1. Clean up old test data
    console.log('Cleaning up old test documents...');
    const eventsSnap = await db.collection('events')
      .where('organizerId', '==', organizerId)
      .get();
    
    for (const doc of eventsSnap.docs) {
      await db.collection('eventRegistrations')
        .where('eventId', '==', doc.id)
        .get()
        .then(snap => Promise.all(snap.docs.map(rDoc => rDoc.ref.delete())));
      
      await db.collection('eventFeedback')
        .where('eventId', '==', doc.id)
        .get()
        .then(snap => Promise.all(snap.docs.map(fDoc => fDoc.ref.delete())));

      await doc.ref.delete();
    }
    console.log('✔ Cleanup complete.');

    // 2. Test Event Creation
    console.log('Testing Event creation...');
    const event = await eventService.createEvent({
      title: 'Water Conservation Campaign',
      description: 'Learn simple ways to recycle and conserve water.',
      category: 'Campaign',
      venue: 'Eco Science Center',
      mode: 'In-Person',
      startDate: new Date(),
      endDate: new Date(Date.now() + 3600000),
      registrationDeadline: new Date(Date.now() + 1800000),
      maxParticipants: 2
    }, organizerId);

    console.log('Created Event ID:', event.eventId);
    if (event.title !== 'Water Conservation Campaign' || event.maxParticipants !== 2) {
      throw new Error('Event data mismatch.');
    }
    console.log('✔ Event creation assertions passed.');

    // 3. Test Student Registration
    console.log('Testing Student registration...');
    const reg = await eventService.registerForEvent(event.eventId, testUserId);
    console.log('Created Registration ID:', reg.registrationId);
    
    const eventDoc = await db.collection('events').doc(event.eventId).get();
    if (eventDoc.data().registeredCount !== 1) {
      throw new Error('Registration count increment mismatch.');
    }
    console.log('✔ Registration assertions passed.');

    // 4. Test Registration Limits (Capacity test)
    console.log('Testing registration capacity limit restrictions...');
    // Register secondary test students to trigger overflow
    await eventService.registerForEvent(event.eventId, 'test_user_overflow_1');
    
    try {
      await eventService.registerForEvent(event.eventId, 'test_user_overflow_2');
      throw new Error('Registration overflow restriction failed.');
    } catch (err) {
      if (err.message.includes('limit reached')) {
        console.log('Successfully blocked overflow registration: "limit reached"');
      } else {
        throw err;
      }
    }
    console.log('✔ Registration limits assertions passed.');

    // 5. Test Attendance Check-ins
    console.log('Testing Attendance check-in logging...');
    await eventService.checkAttendance(event.eventId, testUserId);
    
    const regDoc = await db.collection('eventRegistrations').doc(reg.registrationId).get();
    if (!regDoc.data().attendance) {
      throw new Error('Attendance check-in flag was not set to true.');
    }
    console.log('✔ Attendance check-ins assertions passed.');

    // 6. Test Feedback Submissions
    console.log('Testing participant Feedback submissions...');
    const feedback = await eventService.submitFeedback(event.eventId, testUserId, 5, 'Highly educational campaign!');
    console.log('Submitted Feedback ID:', feedback.feedbackId);

    const fDoc = await db.collection('eventFeedback').doc(feedback.feedbackId).get();
    if (fDoc.data().rating !== 5) {
      throw new Error('Feedback rating value mismatch.');
    }
    console.log('✔ Feedback assertions passed.');

    // 7. Cleanup
    console.log('Cleaning up mock test documents...');
    await db.collection('events').doc(event.eventId).delete();
    await db.collection('eventRegistrations').doc(reg.registrationId).delete();
    await db.collection('eventRegistrations').doc(`${event.eventId}_test_user_overflow_1`).delete(); // transaction keys are generated differently, clean by query
    
    const finalCleanSnap = await db.collection('eventRegistrations').where('eventId', '==', event.eventId).get();
    for (const doc of finalCleanSnap.docs) {
      await doc.ref.delete();
    }
    await db.collection('eventFeedback').doc(feedback.feedbackId).delete();
    console.log('✔ Cleanup complete.');

    console.log('--- ALL PLATFORM EVENT TESTS PASSED SUCCESSFULLY! ---');
  } catch (error) {
    console.error('❌ INTEGRATION TEST FAILED:', error);
    process.exit(1);
  }
}

runTests();
