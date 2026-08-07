const { db } = require('../config/firebase');

exports.saveProgress = async (studentId, courseId, lessonId, watchedSeconds, durationSeconds) => {
    try {
        const percentage = durationSeconds > 0 ? (watchedSeconds / durationSeconds) * 100 : 0;
        const completed = percentage >= 90; // Mark complete if 90% or more watched

        const progressRef = db.collection('progress').doc(`${studentId}_${courseId}_${lessonId}`);
        const progressDoc = await progressRef.get();

        const data = {
            studentId,
            courseId,
            lessonId,
            watchedSeconds,
            durationSeconds,
            percentage,
            lastPosition: watchedSeconds,
            completed,
            lastAccessedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        let justCompleted = false;

        if (!progressDoc.exists) {
            data.createdAt = new Date().toISOString();
            if (completed) {
                data.completedAt = new Date().toISOString();
                justCompleted = true;
            }
            await progressRef.set(data);
        } else {
            const existingData = progressDoc.data();
            if (completed && !existingData.completed) {
                data.completedAt = new Date().toISOString();
                justCompleted = true;
            } else if (existingData.completed) {
                data.completed = true; // Don't un-complete
                data.completedAt = existingData.completedAt;
            }
            // Always update lastPosition and timestamps
            await progressRef.update(data);
        }

        // Now, asynchronously update the enrollment for the course to track overall progress
        if (justCompleted) {
            await updateEnrollmentProgress(studentId, courseId);
        } else {
            // Even if not completed, update the lastAccessedAt on the enrollment
            await db.collection('enrollments').doc(`${studentId}_${courseId}`).set({
                studentId,
                courseId,
                lastAccessedAt: new Date().toISOString(),
                status: 'in_progress'
            }, { merge: true });
        }

        return data;
    } catch (error) {
        console.error('Error saving video progress:', error);
        throw error;
    }
};

const updateEnrollmentProgress = async (studentId, courseId) => {
    try {
        // Fetch all progress for this course by this student
        const progressSnap = await db.collection('progress')
            .where('studentId', '==', studentId)
            .where('courseId', '==', courseId)
            .get();
        
        let completedLessons = 0;
        progressSnap.forEach(doc => {
            if (doc.data().completed) completedLessons++;
        });

        // We ideally need the total required lessons from the course or materials
        // Let's get total materials for this course
        const materialsSnap = await db.collection('courseMaterials').where('courseId', '==', courseId).get();
        const totalLessons = materialsSnap.size || 1; 
        
        const progressPercent = Math.min(100, Math.round((completedLessons / totalLessons) * 100));
        const status = progressPercent >= 100 ? 'completed' : 'in_progress';
        
        const updateData = {
            studentId,
            courseId,
            completedLessons,
            totalLessons,
            progressPercent,
            status,
            lastAccessedAt: new Date().toISOString()
        };

        if (status === 'completed') {
            updateData.completedAt = new Date().toISOString();
        }

        await db.collection('enrollments').doc(`${studentId}_${courseId}`).set(updateData, { merge: true });
    } catch (error) {
        console.error('Error updating enrollment progress:', error);
    }
};

exports.getProgress = async (studentId, courseId, lessonId) => {
    try {
        const progressRef = db.collection('progress').doc(`${studentId}_${courseId}_${lessonId}`);
        const doc = await progressRef.get();
        return doc.exists ? doc.data() : null;
    } catch (error) {
        console.error('Error getting video progress:', error);
        throw error;
    }
};

exports.getCourseProgress = async (studentId, courseId) => {
    try {
        const snapshot = await db.collection('progress')
            .where('studentId', '==', studentId)
            .where('courseId', '==', courseId)
            .get();
            
        const materials = [];
        snapshot.forEach(doc => materials.push(doc.data()));
        return materials;
    } catch (error) {
        console.error('Error getting course progress:', error);
        throw error;
    }
};

exports.getContinueLearning = async (studentId) => {
    try {
        // Find in-progress enrollments
        const enrollmentsSnap = await db.collection('enrollments')
            .where('studentId', '==', studentId)
            .where('status', '==', 'in_progress')
            .get();
            
        const enrollments = [];
        enrollmentsSnap.forEach(doc => enrollments.push(doc.data()));
        
        // Sort by lastAccessedAt descending
        enrollments.sort((a, b) => {
            const dateA = new Date(a.lastAccessedAt || 0).getTime();
            const dateB = new Date(b.lastAccessedAt || 0).getTime();
            return dateB - dateA;
        });
        
        return enrollments.slice(0, 5); // Return last 5 in-progress
    } catch (error) {
        console.error('Error getting continue learning items:', error);
        throw error;
    }
};
