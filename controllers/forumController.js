/**
 * Forum Controller
 * Handles HTTP requests for listing, viewing, creating, editing, and moderating posts,
 * comments, likes, bookmarks, and reported audits.
 */

const { db } = require('../config/firebase');
const forumService = require('../services/forumService');
const aiService = require('../services/aiService');
const markdownService = require('../services/markdownService');

// Helper to check user authority (author or teacher/admin)
const hasModerationPrivilege = (userDoc) => {
  return userDoc.role === 'teacher' || userDoc.role === 'admin';
};

// GET /forum - List posts
exports.listPosts = async (req, res) => {
  const { category, tag, search, sort = 'createdAt', page = 1 } = req.query;
  const limit = 10;
  const offset = (parseInt(page) - 1) * limit;

  try {
    const { posts, totalCount } = await forumService.listPosts({
      category,
      tag,
      search,
      limit,
      offset,
      sortBy: sort
    });

    // Get bookmarks list for the current user to highlight saved states
    const bookmarkedRef = await db.collection('forumBookmarks')
      .where('userId', '==', req.userDoc.uid)
      .get();
    const bookmarkedIds = bookmarkedRef.docs.map(doc => doc.data().postId);

    res.render('forum/index', {
      title: 'Community Forum - EcoPlatform',
      userDoc: req.userDoc,
      posts,
      bookmarkedIds,
      totalCount,
      currentPage: parseInt(page),
      totalPages: Math.ceil(totalCount / limit),
      category: category || '',
      tag: tag || '',
      search: search || '',
      sort
    });
  } catch (error) {
    console.error('Error listing posts:', error);
    res.redirect('/student/dashboard?error=Failed+to+load+forum.');
  }
};

// GET /forum/:id - Show single post details
exports.showPost = async (req, res) => {
  const postId = req.params.id;
  const userId = req.userDoc.uid;

  try {
    const post = await forumService.getPost(postId);
    const comments = await forumService.getPostComments(postId);

    // Format Markdown content to HTML
    post.htmlContent = markdownService.renderHtml(post.content);
    comments.forEach(c => {
      c.htmlContent = markdownService.renderHtml(c.content);
    });

    // Check user toggle states
    const likedDoc = await db.collection('forumLikes').doc(`${userId}_${postId}`).get();
    const bookmarkedDoc = await db.collection('forumBookmarks').doc(`${userId}_${postId}`).get();

    // AI suggestions features (ran in parallel)
    let aiSummary = 'No summary available.';
    let aiSuggestion = 'No reply suggestions available.';
    let aiTips = 'No green tips available.';

    try {
      const summaryPrompt = `Summarize this environmental post in one sentence:\n${post.content}`;
      const suggestPrompt = `Draft a helpful, supportive environmental educator comment to this post:\n${post.content}`;
      const tipsPrompt = `Provide a short environmental tip related to this topic:\n${post.title} - ${post.content}`;

      const [summaryRes, suggestRes, tipsRes] = await Promise.allSettled([
        aiService.generateResponse(summaryPrompt, 'You are an environmental science educator. Output a one sentence summary.'),
        aiService.generateResponse(suggestPrompt, 'You are a supportive tutor. Draft a short, encouraging comments reply.'),
        aiService.generateResponse(tipsPrompt, 'Provide one short green action tip.')
      ]);

      if (summaryRes.status === 'fulfilled') aiSummary = summaryRes.value;
      if (suggestRes.status === 'fulfilled') aiSuggestion = suggestRes.value;
      if (tipsRes.status === 'fulfilled') aiTips = tipsRes.value;
    } catch (aiErr) {
      console.error('AI Suggestion features failed:', aiErr.message);
    }

    res.render('forum/post', {
      title: `${post.title} - EcoPlatform`,
      userDoc: req.userDoc,
      post,
      comments,
      isLiked: likedDoc.exists,
      isBookmarked: bookmarkedDoc.exists,
      aiSummary,
      aiSuggestion,
      aiTips
    });
  } catch (error) {
    console.error('Error showing post:', error);
    res.redirect('/forum?error=Post+not+found.');
  }
};

// GET /forum/create - Render post creation form
exports.getCreateForm = (req, res) => {
  res.render('forum/create-post', {
    title: 'Create Discussion - EcoPlatform',
    userDoc: req.userDoc
  });
};

// POST /forum/create - Create post
exports.createPost = async (req, res) => {
  const { title, content, category, tags } = req.body;

  if (!title || !content) {
    return res.status(400).send('Title and Content are required fields.');
  }

  try {
    const finalTags = tags ? tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean) : [];

    const newPost = await forumService.createPost({
      title,
      content,
      category,
      tags: finalTags,
      authorId: req.userDoc.uid,
      authorName: req.userDoc.fullName,
      authorRole: req.userDoc.role
    }, req.file);

    if (newPost.status === 'flagged') {
      return res.redirect('/forum?success=Post+submitted+successfully.+Note:+It+is+held+for+moderation+approval.');
    }

    res.redirect(`/forum/${newPost.postId}`);
  } catch (error) {
    console.error('Error creating post:', error);
    res.redirect('/forum?error=Failed+to+publish+post.');
  }
};

// GET /forum/edit/:id - Render post edit form
exports.getEditForm = async (req, res) => {
  const postId = req.params.id;

  try {
    const post = await forumService.getPost(postId);
    if (post.authorId !== req.userDoc.uid && !hasModerationPrivilege(req.userDoc)) {
      return res.redirect('/forum?error=Unauthorized+access.');
    }

    res.render('forum/edit-post', {
      title: 'Edit Post - EcoPlatform',
      userDoc: req.userDoc,
      post
    });
  } catch (error) {
    console.error('Error loading edit form:', error);
    res.redirect('/forum?error=Post+not+found.');
  }
};

// POST /forum/edit/:id - Edit post
exports.editPost = async (req, res) => {
  const postId = req.params.id;
  const { title, content, category, tags } = req.body;

  try {
    const finalTags = tags ? tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean) : [];

    await forumService.editPost(postId, {
      title,
      content,
      category,
      tags: finalTags
    }, req.userDoc.uid, hasModerationPrivilege(req.userDoc));

    res.redirect(`/forum/${postId}`);
  } catch (error) {
    console.error('Error updating post:', error);
    res.redirect('/forum?error=Failed+to+update+post.');
  }
};

// POST /forum/delete/:id - Delete post
exports.deletePost = async (req, res) => {
  const postId = req.params.id;

  try {
    const post = await forumService.getPost(postId);
    if (post.authorId !== req.userDoc.uid && !hasModerationPrivilege(req.userDoc)) {
      return res.redirect('/forum?error=Unauthorized+delete+request.');
    }

    await forumService.deletePost(postId);
    res.redirect('/forum?success=Post+deleted+successfully.');
  } catch (error) {
    console.error('Error deleting post:', error);
    res.redirect('/forum?error=Failed+to+delete+post.');
  }
};

// POST /forum/comment - Add comment
exports.addComment = async (req, res) => {
  const { postId, content } = req.body;

  if (!postId || !content) {
    return res.redirect('/forum?error=Invalid+comment+submission.');
  }

  try {
    await forumService.addComment({
      postId,
      content,
      authorId: req.userDoc.uid,
      authorName: req.userDoc.fullName,
      authorRole: req.userDoc.role
    });

    res.redirect(`/forum/${postId}`);
  } catch (error) {
    console.error('Error adding comment:', error);
    res.redirect(`/forum/${postId}?error=Comment+failed.`);
  }
};

// POST /forum/comment/delete - Delete comment
exports.deleteComment = async (req, res) => {
  const { commentId, postId } = req.body;

  try {
    // Basic verification: user can delete their own comment, teachers/admins can delete any
    const commentRef = db.collection('forumComments').doc(commentId);
    const doc = await commentRef.get();
    if (!doc.exists) throw new Error('Comment not found.');
    const comment = doc.data();

    if (comment.authorId !== req.userDoc.uid && !hasModerationPrivilege(req.userDoc)) {
      return res.redirect(`/forum/${postId}?error=Unauthorized+comment+removal.`);
    }

    await forumService.deleteComment(commentId, postId);
    res.redirect(`/forum/${postId}?success=Comment+removed.`);
  } catch (error) {
    console.error('Error deleting comment:', error);
    res.redirect('/forum?error=Failed+to+remove+comment.');
  }
};

// POST /forum/like - Toggle Like (AJAX)
exports.toggleLike = async (req, res) => {
  const { postId } = req.body;
  if (!postId) return res.status(400).json({ success: false, error: 'Post ID required.' });

  try {
    const result = await forumService.toggleLike(req.userDoc.uid, postId);
    res.json({ success: true, liked: result.liked });
  } catch (error) {
    console.error('Like toggle error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// POST /forum/bookmark - Toggle Bookmark (AJAX)
exports.toggleBookmark = async (req, res) => {
  const { postId } = req.body;
  if (!postId) return res.status(400).json({ success: false, error: 'Post ID required.' });

  try {
    const result = await forumService.toggleBookmark(req.userDoc.uid, postId);
    res.json({ success: true, bookmarked: result.bookmarked });
  } catch (error) {
    console.error('Bookmark toggle error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// POST /forum/report - Flag post
exports.reportPost = async (req, res) => {
  const { postId, reason } = req.body;

  if (!postId || !reason) {
    return res.redirect('/forum?error=Report+fields+required.');
  }

  try {
    await forumService.reportPost({
      postId,
      reportedBy: req.userDoc.uid,
      reason
    });

    res.redirect(`/forum/${postId}?success=Post+flagged+for+moderation.`);
  } catch (error) {
    console.error('Report submission failed:', error);
    res.redirect('/forum?error=Report+failed.');
  }
};

// GET /forum/bookmarks - User bookmarks
exports.bookmarks = async (req, res) => {
  try {
    const bookmarksRef = await db.collection('forumBookmarks')
      .where('userId', '==', req.userDoc.uid)
      .get();
    const postIds = bookmarksRef.docs.map(doc => doc.data().postId);

    let posts = [];
    if (postIds.length > 0) {
      const postsSnap = await db.collection('forumPosts')
        .where('postId', 'in', postIds.slice(0, 10)) // limit array filter size
        .get();
      posts = postsSnap.docs.map(doc => doc.data()).filter(p => p.status === 'active');
    }

    res.render('forum/bookmarks', {
      title: 'My Bookmarks - EcoPlatform',
      userDoc: req.userDoc,
      posts
    });
  } catch (error) {
    console.error('Error fetching bookmarks:', error);
    res.redirect('/forum?error=Failed+to+load+bookmarks.');
  }
};

// GET /forum/myposts - User posts
exports.myPosts = async (req, res) => {
  try {
    const postsSnap = await db.collection('forumPosts')
      .where('authorId', '==', req.userDoc.uid)
      .where('status', '==', 'active')
      .get();
    const posts = postsSnap.docs.map(doc => doc.data());

    res.render('forum/my-posts', {
      title: 'My Discussions - EcoPlatform',
      userDoc: req.userDoc,
      posts
    });
  } catch (error) {
    console.error('Error fetching user posts:', error);
    res.redirect('/forum?error=Failed+to+load+posts.');
  }
};

// GET /forum/reports - Reported posts log for moderation
exports.reportedPosts = async (req, res) => {
  if (!hasModerationPrivilege(req.userDoc)) {
    return res.redirect('/forum?error=Unauthorized+moderation+access.');
  }

  try {
    const reportsSnap = await db.collection('forumReports')
      .where('status', '==', 'pending')
      .get();
    const reports = reportsSnap.docs.map(doc => doc.data());

    // Fetch matching post metadata
    const postsRef = db.collection('forumPosts');
    for (const r of reports) {
      const pDoc = await postsRef.doc(r.postId).get();
      r.post = pDoc.exists ? pDoc.data() : null;
    }

    res.render('forum/reported-posts', {
      title: 'Pending Content Flag Audits - EcoPlatform',
      userDoc: req.userDoc,
      reports
    });
  } catch (error) {
    console.error('Error loading reports:', error);
    res.redirect('/forum?error=Failed+to+load+reports.');
  }
};

// Moderation Actions
exports.pinPost = async (req, res) => {
  if (!hasModerationPrivilege(req.userDoc)) return res.status(403).send('Forbidden');
  const { postId } = req.body;
  try {
    const postRef = db.collection('forumPosts').doc(postId);
    const doc = await postRef.get();
    if (doc.exists) {
      await postRef.update({ isPinned: !doc.data().isPinned });
    }
    res.redirect(`/forum/${postId}`);
  } catch (err) {
    res.redirect('/forum?error=Moderation+pin+failed.');
  }
};

exports.lockPost = async (req, res) => {
  if (!hasModerationPrivilege(req.userDoc)) return res.status(403).send('Forbidden');
  const { postId } = req.body;
  try {
    const postRef = db.collection('forumPosts').doc(postId);
    const doc = await postRef.get();
    if (doc.exists) {
      await postRef.update({ isLocked: !doc.data().isLocked });
    }
    res.redirect(`/forum/${postId}`);
  } catch (err) {
    res.redirect('/forum?error=Moderation+lock+failed.');
  }
};

exports.featurePost = async (req, res) => {
  if (!hasModerationPrivilege(req.userDoc)) return res.status(403).send('Forbidden');
  const { postId } = req.body;
  try {
    const postRef = db.collection('forumPosts').doc(postId);
    const doc = await postRef.get();
    if (doc.exists) {
      await postRef.update({ isFeatured: !doc.data().isFeatured });
    }
    res.redirect(`/forum/${postId}`);
  } catch (err) {
    res.redirect('/forum?error=Moderation+feature+failed.');
  }
};
