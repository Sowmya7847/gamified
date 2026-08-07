/**
 * Event Management Service
 * Manages environmental campaigns, workshops, student registrations,
 * attendance check-ins, and analytics.
 */

const { db } = require('../config/firebase');
const { v4: uuidv4 } = require('uuid');
const certificateService = require('./certificateService');

/**
 * Create a new event, workshop, or campaign.
 */
const createEvent = async (eventData, organizerId) => {
  const eventRef = db.collection('events');
  const eventId = eventRef.doc().id;

  const newEvent = {
    eventId,
    title: eventData.title,
    description: eventData.description,
    category: eventData.category || 'Campaign', // Campaign, Workshop, Seminar
    venue: eventData.venue || 'Online',
    mode: eventData.mode || 'Online', // Online, In-Person
    bannerImage: eventData.bannerImage || '',
    galleryImages: [],
    startDate: new Date(eventData.startDate),
    endDate: new Date(eventData.endDate),
    registrationDeadline: new Date(eventData.registrationDeadline),
    maxParticipants: parseInt(eventData.maxParticipants) || 100,
    registeredCount: 0,
    status: 'published', // published, archived, draft
    organizerId,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  await eventRef.doc(eventId).set(newEvent);
  return newEvent;
};

/**
 * Retrieve a specific event.
 */
const getEvent = async (eventId) => {
  const doc = await db.collection('events').doc(eventId).get();
  if (!doc.exists) return null;
  return doc.data();
};

/**
 * List events with optional category/status filters.
 */
const listEvents = async (filters = {}) => {
  let query = db.collection('events');

  if (filters.category) {
    query = query.where('category', '==', filters.category);
  }
  if (filters.status) {
    query = query.where('status', '==', filters.status);
  }

  const snap = await query.get();
  return snap.docs.map(doc => doc.data());
};

/**
 * Register a student for an event.
 */
const registerForEvent = async (eventId, userId) => {
  const eventRef = db.collection('events').doc(eventId);
  const regRef = db.collection('eventRegistrations');

  return await db.runTransaction(async (transaction) => {
    const eventDoc = await transaction.get(eventRef);
    if (!eventDoc.exists) throw new Error('Event does not exist.');

    const event = eventDoc.data();
    if (new Date() > new Date(event.registrationDeadline)) {
      throw new Error('Registration deadline has passed.');
    }
    if (event.registeredCount >= event.maxParticipants) {
      throw new Error('Registration limit reached.');
    }

    // Check if already registered
    const dupCheck = await regRef
      .where('eventId', '==', eventId)
      .where('userId', '==', userId)
      .get();
    
    if (!dupCheck.empty) {
      throw new Error('You are already registered for this event.');
    }

    const registrationId = uuidv4();
    const registration = {
      registrationId,
      eventId,
      userId,
      attendance: false,
      certificateIssued: false,
      feedbackSubmitted: false,
      registeredAt: new Date()
    };

    transaction.set(regRef.doc(registrationId), registration);
    transaction.update(eventRef, {
      registeredCount: event.registeredCount + 1,
      updatedAt: new Date()
    });

    return registration;
  });
};

/**
 * Check-in/log event attendance.
 */
const checkAttendance = async (eventId, userId) => {
  const regSnap = await db.collection('eventRegistrations')
    .where('eventId', '==', eventId)
    .where('userId', '==', userId)
    .limit(1)
    .get();

  if (regSnap.empty) throw new Error('Student registration not found.');
  const regDoc = regSnap.docs[0];

  await regDoc.ref.update({
    attendance: true,
    attendedAt: new Date()
  });

  // Log attendance in eventAttendanceLogs
  const logRef = db.collection('eventAttendanceLogs');
  const logId = logRef.doc().id;
  await logRef.doc(logId).set({
    logId,
    eventId,
    userId,
    checkedAt: new Date()
  });

  return { success: true };
};

/**
 * Submit participant feedback.
 */
const submitFeedback = async (eventId, userId, rating, comments) => {
  const regSnap = await db.collection('eventRegistrations')
    .where('eventId', '==', eventId)
    .where('userId', '==', userId)
    .limit(1)
    .get();

  if (regSnap.empty) throw new Error('You must be registered to leave feedback.');
  const regDoc = regSnap.docs[0];

  const feedbackRef = db.collection('eventFeedback');
  const feedbackId = feedbackRef.doc().id;

  const feedback = {
    feedbackId,
    eventId,
    userId,
    rating: parseInt(rating) || 5,
    comments: comments || '',
    submittedAt: new Date()
  };

  await feedbackRef.doc(feedbackId).set(feedback);
  await regDoc.ref.update({ feedbackSubmitted: true });

  return feedback;
};

/**
 * Retrieve registrations list for an event.
 */
const getEventRegistrations = async (eventId) => {
  const snap = await db.collection('eventRegistrations')
    .where('eventId', '==', eventId)
    .get();

  const registrations = snap.docs.map(doc => doc.data());
  
  // Enrich user names
  for (const reg of registrations) {
    const userDoc = await db.collection('users').doc(reg.userId).get();
    if (userDoc.exists) {
      reg.userName = userDoc.data().fullName;
      reg.email = userDoc.data().email;
    }
  }

  return registrations;
};

/**
 * Export participant registrations in Excel-compatible CSV.
 */
const exportRegistrationsToCsv = async (eventId) => {
  const regs = await getEventRegistrations(eventId);
  let csvContent = '\uFEFF'; // Excel UTF-8 BOM
  csvContent += 'Registration ID,User ID,Name,Email,Attendance,Registered At\n';

  regs.forEach(r => {
    csvContent += `"${r.registrationId}","${r.userId}","${r.userName || ''}","${r.email || ''}",${r.attendance ? 'Yes' : 'No'},"${new Date(r.registeredAt).toLocaleDateString()}"\n`;
  });

  return csvContent;
};

/**
 * Generate Google Calendar ICS formatted string.
 */
const generateIcsFile = (event) => {
  const formatIcsDate = (date) => {
    return new Date(date).toISOString().replace(/-|:|\.\d\d\d/g, '');
  };

  const start = formatIcsDate(event.startDate);
  const end = formatIcsDate(event.endDate);

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'BEGIN:VEVENT',
    `UID:${event.eventId}@ecoplatform.org`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${event.title}`,
    `DESCRIPTION:${event.description.replace(/\n/g, '\\n')}`,
    `LOCATION:${event.venue}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
};

/**
 * Automatically issue event certificates to attendees.
 */
const issueEventCertificates = async (eventId) => {
  const event = await getEvent(eventId);
  if (!event) throw new Error('Event not found.');

  const regs = await getEventRegistrations(eventId);
  const attendees = regs.filter(r => r.attendance && !r.certificateIssued);

  for (const a of attendees) {
    await certificateService.generateCertificate(
      a.userId,
      a.userName,
      a.email,
      `Certificate of Campaign Participation: ${event.title}`,
      `Earned for active participation in the campaign: ${event.title}.`,
      'event'
    );

    // Mark as issued
    const regSnap = await db.collection('eventRegistrations')
      .where('eventId', '==', eventId)
      .where('userId', '==', a.userId)
      .limit(1)
      .get();
    
    if (!regSnap.empty) {
      await regSnap.docs[0].ref.update({ certificateIssued: true });
    }
  }

  return { success: true, count: attendees.length };
};

module.exports = {
  createEvent,
  getEvent,
  listEvents,
  registerForEvent,
  checkAttendance,
  submitFeedback,
  getEventRegistrations,
  exportRegistrationsToCsv,
  generateIcsFile,
  issueEventCertificates
};
