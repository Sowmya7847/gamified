/**
 * Eco Challenges Integration Tests
 * Validates challenge CRUD, Storage uploads, draft saves, submissions, and approvals.
 */

const { db, admin } = require('../config/firebase');
const { uploadFileToStorage } = require('../utils/storageHelpers');

async function runTests() {
  console.log('--- STARTING ECO CHALLENGE MODULE TESTS ---');

  const testChallengeId = 'test_challenge_abc';
  const testStudentId = 'test_student_xyz';
  const testSubmissionId = 'test_submission_999';

  try {
    // 1. Clean up old test data
    console.log('Cleaning up old test data...');
    await db.collection('ecoChallenges').doc(testChallengeId).delete();
    await db.collection('challengeSubmissions').doc(testSubmissionId).delete();
    await db.collection('progress').doc(`${testStudentId}_${testChallengeId}`).delete();

    // 2. Create a Mock Challenge
    console.log('Testing Challenge Creation...');
    const challengeData = {
      challengeId: testChallengeId,
      title: 'Water Conservation Drive',
      description: 'Audit household water usage.',
      category: 'Water Conservation',
      difficulty: 'Easy',
      points: 120,
      instructions: 'Measure bucket volumes.',
      startDate: null,
      endDate: null,
      deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
      estimatedDuration: '1 hour',
      coverImage: null,
      attachmentUrl: null,
      maxParticipants: 0,
      submissionType: 'hybrid',
      status: 'published',
      visibility: 'public',
      allowResubmission: true,
      type: 'individual',
      createdBy: 'test_teacher_123',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    await db.collection('ecoChallenges').doc(testChallengeId).set(challengeData);
    console.log('✔ Challenge document created.');

    // 3. Test Storage Upload
    console.log('Testing Storage Upload helper...');
    const dummyBuffer = Buffer.from('mock evidence file data content');
    const destPath = `challenges/${testChallengeId}/${testStudentId}/${testSubmissionId}/evidence_test.txt`;
    const mimeType = 'text/plain';

    const uploadedUrl = await uploadFileToStorage(dummyBuffer, destPath, mimeType);
    console.log('✔ File uploaded successfully to Firebase Storage.');
    console.log('Download URL generated:', uploadedUrl);

    if (!uploadedUrl || !uploadedUrl.startsWith('http')) {
      throw new Error('Storage uploaded URL is invalid.');
    }

    // 4. Test Student Accept Challenge
    console.log('Testing Student Accept flow...');
    const subData = {
      submissionId: testSubmissionId,
      challengeId: testChallengeId,
      studentId: testStudentId,
      studentName: 'Eco Student',
      description: '',
      files: [],
      submissionTime: null,
      status: 'accepted',
      feedback: null,
      reviewedBy: null,
      reviewedAt: null,
      pointsAwarded: 0,
      updatedAt: new Date()
    };
    await db.collection('challengeSubmissions').doc(testSubmissionId).set(subData);
    console.log('✔ Submission document accepted state created.');

    // 5. Test Draft save updates
    console.log('Testing Student Draft save updates...');
    const updatedFiles = [
      {
        name: 'evidence_test.txt',
        url: uploadedUrl,
        type: 'pdf' // Mock type
      }
    ];

    await db.collection('challengeSubmissions').doc(testSubmissionId).update({
      description: 'Audit completed. Measured 15 gallons.',
      files: updatedFiles,
      status: 'draft',
      updatedAt: new Date()
    });
    console.log('✔ Draft saved correctly.');

    // 6. Test Student Submit Challenge
    console.log('Testing Student Finalize submission...');
    await db.collection('challengeSubmissions').doc(testSubmissionId).update({
      status: 'pending',
      submissionTime: new Date(),
      updatedAt: new Date()
    });
    console.log('✔ Submission status updated to pending review.');

    // 7. Test Teacher Review Approval Transaction
    console.log('Testing Teacher Review Approval Transaction...');
    const pointsAwarded = 150; // Custom Points Awarded

    const subRef = db.collection('challengeSubmissions').doc(testSubmissionId);
    const userRef = db.collection('users').doc(testStudentId);
    const progressRef = db.collection('progress').doc(`${testStudentId}_${testChallengeId}`);

    // Pre-create user profile to allow transaction increments
    await userRef.set({
      uid: testStudentId,
      fullName: 'Eco Student',
      ecoPoints: 0,
      challengesCompleted: 0
    }, { merge: true });

    await db.runTransaction(async (transaction) => {
      transaction.update(subRef, {
        status: 'approved',
        feedback: 'Fantastic observations on water waste!',
        pointsAwarded: pointsAwarded,
        reviewedBy: 'test_teacher_123',
        reviewedAt: new Date()
      });

      transaction.update(userRef, {
        ecoPoints: admin.firestore.FieldValue.increment(pointsAwarded),
        challengesCompleted: admin.firestore.FieldValue.increment(1)
      });

      transaction.set(progressRef, {
        userId: testStudentId,
        challengeId: testChallengeId,
        status: 'completed',
        completedAt: new Date(),
        pointsAwarded: pointsAwarded
      }, { merge: true });
    });
    console.log('✔ Approval transaction committed successfully.');

    // 8. Verify Incremented points
    console.log('Verifying student points increments...');
    const studentDoc = await userRef.get();
    console.log('Student points after approval:', studentDoc.data().ecoPoints);
    if (studentDoc.data().ecoPoints !== 150 || studentDoc.data().challengesCompleted !== 1) {
      throw new Error('Transaction increments failed.');
    }
    console.log('✔ Verification passed.');

    // 9. Cleanup
    console.log('Cleaning up test data...');
    await db.collection('ecoChallenges').doc(testChallengeId).delete();
    await db.collection('challengeSubmissions').doc(testSubmissionId).delete();
    await db.collection('progress').doc(`${testStudentId}_${testChallengeId}`).delete();
    await userRef.delete();
    console.log('✔ Cleanup complete.');

    console.log('--- ALL ECO CHALLENGE TESTS PASSED SUCCESSFULLY! ---');
  } catch (error) {
    console.error('❌ TEST RUNNER FAILED:', error);
    process.exit(1);
  }
}

runTests();
