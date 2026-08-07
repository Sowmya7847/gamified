/**
 * Forum Module Integration Tests
 * Validates post publication, comment counters, toggle likes, bookmark rosters,
 * content reporting, and deletion audits.
 */

const { db } = require('../config/firebase');
const forumService = require('../services/forumService');

async function runTests() {
  console.log('--- STARTING PLATFORM FORUM INTEGRATION TESTS ---');

  const testUserId = 'test_forum_student_555';
  const testPostId = 'test_forum_post_xyz';

  try {
    // 1. Clean up old test data
    console.log('Cleaning up old test documents...');
    await db.collection('forumPosts').doc(testPostId).delete();
    await db.collection('forumComments').where('postId', '==', testPostId).get()
      .then(snap => Promise.all(snap.docs.map(doc => doc.ref.delete())));
    await db.collection('forumLikes').doc(`${testUserId}_${testPostId}`).delete();
    await db.collection('forumBookmarks').doc(`${testUserId}_${testPostId}`).delete();
    await db.collection('forumReports').where('postId', '==', testPostId).get()
      .then(snap => Promise.all(snap.docs.map(doc => doc.ref.delete())));
    console.log('✔ Cleanup complete.');

    // 2. Test Post Publication (creates dummy with specific ID to bypass doc auto-id if needed,
    // or test using custom mock data set)
    console.log('Testing Post creation...');
    const postData = {
      title: 'Protecting Urban Water Supplies',
      content: 'We need to deploy localized micro-recycling projects to protect water sheds.',
      category: 'EcoActivities',
      authorId: testUserId,
      authorName: 'Alex Activist',
      authorRole: 'student',
      tags: ['water', 'urban']
    };

    const newPost = await forumService.createPost(postData);
    console.log('Created post ID:', newPost.postId);
    console.log('Created tags:', newPost.tags);

    if (newPost.title !== postData.title || newPost.tags.length !== 2) {
      throw new Error('Post creation parameters mismatch.');
    }
    console.log('✔ Post creation assertions passed.');

    const tempPostId = newPost.postId;

    // 3. Test Show Post details and views increment
    console.log('Testing Get Post details and views increment...');
    const postDetail = await forumService.getPost(tempPostId);
    console.log('Views count after fetch 1:', postDetail.views);
    if (postDetail.views !== 1) {
      throw new Error('Post views count did not increment.');
    }
    console.log('✔ Post detail fetch assertions passed.');

    // 4. Test Edit Post
    console.log('Testing Edit Post content edits...');
    const editUpdates = {
      title: 'Protecting Urban Water Reservoirs',
      content: 'Refactored explanation for water conservation.',
      tags: ['water', 'urban', 'recycling']
    };
    const editedPost = await forumService.editPost(tempPostId, editUpdates, testUserId);
    console.log('Edited title:', editedPost.title);
    if (editedPost.title !== editUpdates.title || editedPost.tags.length !== 3) {
      throw new Error('Post edits validation failed.');
    }
    console.log('✔ Post edit assertions passed.');

    // 5. Test Comment publication
    console.log('Testing comment submission...');
    const comment = await forumService.addComment({
      postId: tempPostId,
      content: 'This is a **great** suggestion!',
      authorId: testUserId,
      authorName: 'Commenter Friend',
      authorRole: 'student'
    });
    console.log('Created comment ID:', comment.commentId);

    const postAfterComment = await db.collection('forumPosts').doc(tempPostId).get();
    console.log('Updated post comments count:', postAfterComment.data().comments);
    if (postAfterComment.data().comments !== 1) {
      throw new Error('Comments counter failed to increment on post.');
    }
    console.log('✔ Comment posting assertions passed.');

    // 6. Test Toggle Like
    console.log('Testing toggle like triggers...');
    const likeResult = await forumService.toggleLike(testUserId, tempPostId);
    console.log('First toggle like state (liked):', likeResult.liked);
    
    const postAfterLike = await db.collection('forumPosts').doc(tempPostId).get();
    console.log('Likes count on post:', postAfterLike.data().likes);
    if (!likeResult.liked || postAfterLike.data().likes !== 1) {
      throw new Error('Like increment action failed.');
    }

    const unlikeResult = await forumService.toggleLike(testUserId, tempPostId);
    console.log('Second toggle unlike state (liked):', unlikeResult.liked);
    if (unlikeResult.liked) {
      throw new Error('Unlike action failed to toggle.');
    }
    console.log('✔ Toggle likes assertions passed.');

    // 7. Test Toggle Bookmarks
    console.log('Testing toggle bookmark triggers...');
    const bookmarkResult = await forumService.toggleBookmark(testUserId, tempPostId);
    console.log('Bookmark toggle state (bookmarked):', bookmarkResult.bookmarked);
    if (!bookmarkResult.bookmarked) {
      throw new Error('Bookmark toggle failed.');
    }
    console.log('✔ Bookmark assertions passed.');

    // 8. Test Content Reporting Flag
    console.log('Testing content reporting flags...');
    const report = await forumService.reportPost({
      postId: tempPostId,
      reportedBy: testUserId,
      reason: 'Harassment / Toxicity'
    });
    console.log('Created report ID:', report.reportId);
    if (report.reason !== 'Harassment / Toxicity') {
      throw new Error('Content report registry failed.');
    }
    console.log('✔ Content report assertions passed.');

    // 9. Test Deletion
    console.log('Testing post removal...');
    await forumService.deletePost(tempPostId);
    const postAfterDelete = await db.collection('forumPosts').doc(tempPostId).get();
    console.log('Post status after delete:', postAfterDelete.data().status);
    if (postAfterDelete.data().status !== 'deleted') {
      throw new Error('Post deletion flag failed.');
    }
    console.log('✔ Post deletion assertions passed.');

    // 10. Clean up generated post
    console.log('Cleaning up mock test documents...');
    await db.collection('forumPosts').doc(tempPostId).delete();
    await db.collection('forumComments').doc(comment.commentId).delete();
    await db.collection('forumBookmarks').doc(`${testUserId}_${tempPostId}`).delete();
    await db.collection('forumReports').doc(report.reportId).delete();
    console.log('✔ Cleanup complete.');

    console.log('--- ALL PLATFORM FORUM TESTS PASSED SUCCESSFULLY! ---');
  } catch (error) {
    console.error('❌ INTEGRATION TEST FAILED:', error);
    process.exit(1);
  }
}

runTests();
