const { db } = require('../config/firebase');
const { v4: uuidv4 } = require('uuid');

exports.listClasses = async (req, res) => {
    try {
        const classesRef = db.collection('liveClasses');
        const snapshot = await classesRef.get();
        let classes = [];
        snapshot.forEach(doc => {
            classes.push({ id: doc.id, ...doc.data() });
        });

        // Client side sort
        classes.sort((a, b) => new Date(b.scheduledAt) - new Date(a.scheduledAt));

        res.render('live-classes/list', {
            title: 'Live Classes',
            userDoc: req.userDoc,
            classes: classes
        });
    } catch (error) {
        console.error('Error fetching live classes:', error);
        res.status(500).send('Error loading live classes');
    }
};

exports.createClassForm = (req, res) => {
    res.render('live-classes/create', {
        title: 'Schedule Live Class',
        userDoc: req.userDoc
    });
};

exports.createClass = async (req, res) => {
    try {
        const { title, subject, grade, maxStudents, scheduledAt, duration, platform, meetingId, description } = req.body;
        
        const newClass = {
            title,
            subject,
            grade: parseInt(grade),
            maxStudents: parseInt(maxStudents),
            scheduledAt: new Date(scheduledAt).toISOString(),
            duration: parseInt(duration),
            platform,
            meetingId: meetingId || `ncert-lms-${uuidv4()}`,
            description,
            teacherId: req.user.uid,
            teacherName: req.userDoc.name,
            status: 'scheduled',
            createdAt: new Date().toISOString()
        };

        await db.collection('liveClasses').add(newClass);
        res.redirect('/live-classes');
    } catch (error) {
        console.error('Error scheduling class:', error);
        res.status(500).send('Error scheduling class');
    }
};

exports.classDetails = async (req, res) => {
    try {
        const classId = req.params.id;
        const classDoc = await db.collection('liveClasses').doc(classId).get();

        if (!classDoc.exists) {
            return res.status(404).send('Class not found');
        }

        const liveClass = { id: classDoc.id, ...classDoc.data() };
        const isTeacher = (req.user.uid === liveClass.teacherId);

        // Fetch attendees
        const attendeesRef = db.collection('liveClasses').doc(classId).collection('attendees');
        const attSnapshot = await attendeesRef.get();
        let attendees = [];
        attSnapshot.forEach(doc => {
            attendees.push({ id: doc.id, ...doc.data() });
        });

        attendees.sort((a, b) => new Date(a.joinedAt) - new Date(b.joinedAt));

        res.render('live-classes/details', {
            title: liveClass.title,
            userDoc: req.userDoc,
            liveClass,
            attendees,
            isTeacher
        });
    } catch (error) {
        console.error('Error fetching class details:', error);
        res.status(500).send('Error loading class details');
    }
};

exports.startClass = async (req, res) => {
    try {
        const classId = req.params.id;
        const classRef = db.collection('liveClasses').doc(classId);
        
        await classRef.update({
            status: 'live',
            startedAt: new Date().toISOString()
        });

        res.redirect(`/live-classes/${classId}`);
    } catch (error) {
        console.error('Error starting class:', error);
        res.status(500).send('Error starting class');
    }
};

exports.endClass = async (req, res) => {
    try {
        const classId = req.params.id;
        const classRef = db.collection('liveClasses').doc(classId);
        
        await classRef.update({
            status: 'ended',
            endedAt: new Date().toISOString()
        });

        res.redirect(`/live-classes/${classId}`);
    } catch (error) {
        console.error('Error ending class:', error);
        res.status(500).send('Error ending class');
    }
};

exports.joinClass = async (req, res) => {
    try {
        const classId = req.params.id;
        const classRef = db.collection('liveClasses').doc(classId);
        
        const attendeeRef = classRef.collection('attendees').doc(req.user.uid);
        const attendeeDoc = await attendeeRef.get();

        if (!attendeeDoc.exists) {
            await attendeeRef.set({
                userId: req.user.uid,
                userName: req.userDoc.name,
                role: req.userDoc.role,
                joinedAt: new Date().toISOString()
            });
        }
        
        res.status(200).send('Attendance marked');
    } catch (error) {
        console.error('Error joining class:', error);
        res.status(500).send('Error joining class');
    }
};
