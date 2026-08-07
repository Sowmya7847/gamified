/**
 * User Profile & Dashboards Integration Tests
 * Validates profile fields edits, Storage uploads mock url saves, credentials edits,
 * and admin user roster management.
 */

const { db, admin } = require('../config/firebase');
const profileService = require('../services/profileService');

async function runTests() {
  console.log('--- STARTING PROFILE & DASHBOARD INTEGRATION TESTS ---');

  const testUserId = 'test_profile_user_777';

  try {
    // 1. Clean up old test data
    console.log('Cleaning up old test data...');
    await db.collection('users').doc(testUserId).delete();
    console.log('✔ Cleanup complete.');

    // 2. Pre-create a mock user document
    const mockUserData = {
      uid: testUserId,
      fullName: 'John Green',
      email: 'john.green@ecotest.com',
      role: 'student',
      status: 'active',
      school: 'Green Academy',
      class: 'Class A',
      phone: '',
      bio: '',
      interests: [],
      createdAt: new Date()
    };
    await db.collection('users').doc(testUserId).set(mockUserData);
    console.log('✔ Mock user created.');

    // 3. Test updateProfileData
    console.log('Testing Profile Update Service...');
    const updatePayload = {
      fullName: 'John Eco Warrior',
      phone: '+1 555-8899',
      bio: 'Actively volunteering for carbon neutral school campus.',
      department: 'Environmental Science',
      class: 'Class B',
      institution: 'Eco College',
      interests: ['Waste Segregation', 'Climate Change'],
      socialLinks: {
        twitter: 'twitter.com/johneco',
        github: 'github.com/johneco',
        linkedin: 'linkedin.com/in/johneco'
      }
    };

    await profileService.updateProfileData(testUserId, updatePayload);

    let doc = await db.collection('users').doc(testUserId).get();
    let updated = doc.data();
    console.log('Updated user phone:', updated.phone);
    console.log('Updated user bio:', updated.bio);

    if (updated.fullName !== 'John Eco Warrior' || updated.phone !== '+1 555-8899' || updated.class !== 'Class B') {
      throw new Error('Profile update service failed.');
    }
    console.log('✔ Profile update assertions passed.');

    // 4. Test Avatar Upload Mock Url registration
    console.log('Testing Avatar Media URL registration...');
    const mockAvatarUrl = 'https://storage.googleapis.com/sjglp-2805c.appspot.com/profiles/test_profile_user_777/profile.jpg';
    await profileService.updateProfileData(testUserId, { profileImage: mockAvatarUrl });

    doc = await db.collection('users').doc(testUserId).get();
    updated = doc.data();
    console.log('Avatar URL saved:', updated.profileImage);
    if (updated.profileImage !== mockAvatarUrl) {
      throw new Error('Avatar image URL registration failed.');
    }
    console.log('✔ Avatar URL registration passed.');

    // 5. Test Admin Role Management
    console.log('Testing Admin Role update actions...');
    await db.collection('users').doc(testUserId).update({
      role: 'teacher',
      updatedAt: new Date()
    });

    doc = await db.collection('users').doc(testUserId).get();
    if (doc.data().role !== 'teacher') {
      throw new Error('Admin role management update failed.');
    }
    console.log('✔ Admin role updates passed.');

    // 6. Test Admin Status Deactivation
    console.log('Testing Admin Status toggle actions...');
    await db.collection('users').doc(testUserId).update({
      status: 'inactive',
      updatedAt: new Date()
    });

    doc = await db.collection('users').doc(testUserId).get();
    if (doc.data().status !== 'inactive') {
      throw new Error('Admin status deactivation failed.');
    }
    console.log('✔ Admin deactivation toggles passed.');

    // 7. Cleanup
    console.log('Cleaning up mock user details...');
    await db.collection('users').doc(testUserId).delete();
    console.log('✔ Cleanup complete.');

    console.log('--- ALL PROFILE MODULE TESTS PASSED SUCCESSFULLY! ---');
  } catch (error) {
    console.error('❌ INTEGRATION TEST FAILED:', error);
    process.exit(1);
  }
}

runTests();
