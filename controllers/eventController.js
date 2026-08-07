/**
 * Event Controller
 * Manages HTTP endpoints for browse grids, calendar views,
 * registrations, and attendance scanning records.
 */

const eventService = require('../services/eventService');
const { db } = require('../config/firebase');

// GET /events - Student Event Feed
exports.listEvents = async (req, res) => {
  try {
    const filters = { status: 'published' };
    if (req.query.category) filters.category = req.query.category;

    const events = await eventService.listEvents(filters);

    res.render('events', {
      title: 'Events & Campaigns - NCERT LMS',
      userDoc: req.userDoc,
      events,
      category: req.query.category || null,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error loading events:', error);
    res.redirect('/student/dashboard?error=Failed+to+load+events.');
  }
};

// GET /events/:id - Event Details Panel
exports.eventDetails = async (req, res) => {
  const eventId = req.params.id;
  try {
    const event = await eventService.getEvent(eventId);
    if (!event) throw new Error('Event not found.');

    // Check if user is registered
    const regSnap = await db.collection('eventRegistrations')
      .where('eventId', '==', eventId)
      .where('userId', '==', req.userDoc.uid)
      .limit(1)
      .get();
    
    const isRegistered = !regSnap.empty;
    const registration = isRegistered ? regSnap.docs[0].data() : null;

    res.render('event-details', {
      title: `${event.title} Details`,
      userDoc: req.userDoc,
      event,
      isRegistered,
      registration
    });
  } catch (error) {
    console.error('Error showing event details:', error);
    res.redirect('/events?error=Event+not+found.');
  }
};

// POST /events/register/:id - Handle Registration submission
exports.registerEvent = async (req, res) => {
  const eventId = req.params.id;
  try {
    await eventService.registerForEvent(eventId, req.userDoc.uid);
    res.redirect(`/events/${eventId}?success=Successfully+registered+for+event.`);
  } catch (error) {
    console.error('Registration error:', error);
    res.redirect(`/events/${eventId}?error=${encodeURIComponent(error.message)}`);
  }
};

// GET /events/calendar - Calendar view EJS
exports.calendarView = async (req, res) => {
  try {
    const events = await eventService.listEvents({ status: 'published' });
    res.render('calendar', {
      title: 'Environmental Events Calendar',
      userDoc: req.userDoc,
      events
    });
  } catch (error) {
    console.error('Error loading calendar:', error);
    res.redirect('/events?error=Failed+to+load+calendar.');
  }
};

// GET /events/export/:id - Export attendees to CSV
exports.exportRegistrations = async (req, res) => {
  const eventId = req.params.id;
  try {
    const csv = await eventService.exportRegistrationsToCsv(eventId);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=event_${eventId}_participants.csv`);
    res.send(csv);
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).send('Internal Server Error');
  }
};

// POST /events/feedback - Handle event ratings
exports.submitFeedback = async (req, res) => {
  const { eventId, rating, comments } = req.body;
  try {
    await eventService.submitFeedback(eventId, req.userDoc.uid, rating, comments);
    res.redirect(`/events/${eventId}?success=Thank+you+for+your+feedback.`);
  } catch (error) {
    console.error('Feedback error:', error);
    res.redirect(`/events/${eventId}?error=Failed+to+submit+feedback.`);
  }
};

// GET /events/gallery/:id - Photos gallery view
exports.eventGallery = async (req, res) => {
  const eventId = req.params.id;
  try {
    const event = await eventService.getEvent(eventId);
    if (!event) throw new Error('Event not found.');

    res.render('event-gallery', {
      title: `${event.title} Image Gallery`,
      userDoc: req.userDoc,
      event
    });
  } catch (error) {
    console.error('Gallery loading error:', error);
    res.redirect('/events?error=Gallery+not+found.');
  }
};

// GET /teacher/events - Educator Event Registry manager
exports.teacherEventManager = async (req, res) => {
  try {
    const events = await eventService.listEvents();
    res.render('teacher/event-manager', {
      title: 'Campuses Events Registry - EcoPlatform',
      userDoc: req.userDoc,
      events
    });
  } catch (error) {
    console.error('Teacher manager load error:', error);
    res.redirect('/teacher/dashboard?error=Failed+to+load+manager.');
  }
};

// POST /events/create - Create Event (Teachers/Admins)
exports.postCreateEvent = async (req, res) => {
  try {
    await eventService.createEvent(req.body, req.userDoc.uid);
    res.redirect('/teacher/events?success=Event+created+successfully.');
  } catch (error) {
    console.error('Create event error:', error);
    res.redirect('/teacher/events?error=Failed+to+create+event.');
  }
};

// POST /events/issue-certificates/:id - Issue automated certs
exports.postIssueCertificates = async (req, res) => {
  const eventId = req.params.id;
  try {
    const result = await eventService.issueEventCertificates(eventId);
    res.redirect(`/teacher/events?success=Issued+${result.count}+participation+certificates.`);
  } catch (error) {
    console.error('Manual certificate issue error:', error);
    res.redirect(`/teacher/events?error=Failed+to+issue+participation+certificates.`);
  }
};

// GET /admin/events - Admin Events Panel
exports.adminEventManager = async (req, res) => {
  try {
    const events = await eventService.listEvents();
    res.render('admin/event-manager', {
      title: 'Events Approval Audit Console - EcoPlatform',
      userDoc: req.userDoc,
      events
    });
  } catch (error) {
    console.error('Admin manager load error:', error);
    res.redirect('/admin/dashboard?error=Failed+to+load+audits.');
  }
};
