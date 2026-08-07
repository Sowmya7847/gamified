/**
 * Forum Service
 * Coordinates database interactions for discussions, comments, reports, likes,
 * and bookmarks. Integrates with Storage for image uploads.
 */

const { db, bucket } = require('../config/firebase');
const aiService = require('./aiService');

/**
 * Create a new forum post.
 */
const createPost = async (postData, file = null) => {
  const postsRef = db.collection('forumPosts');
  const postId = postsRef.doc().id;

  let attachments = [];
  if (file) {
    const filename = `${Date.now()}_${file.originalname}`;
    const destination = `forum/${postId}/${filename}`;
    const fileUpload = bucket.file(destination);

    await fileUpload.save(file.buffer, {
      contentType: file.mimetype,
      resumable: false
    });

    // Make file public or use dynamic signed url. Using standard public link:
    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${destination}`;
    attachments.push(publicUrl);
  }

  // AI Moderation & Auto Tags
  let status = 'active';
  let finalTags = postData.tags || [];

  try {
    // 1. Spam & Toxicity Audit
    const moderationPrompt = `Evaluate this discussion post:
Title: ${postData.title}
Content: ${postData.content}

Is this post spam, toxic, or off-topic? Respond with exactly one word: 'SPAM', 'TOXIC', or 'CLEAN'.`;
    const modResult = await aiService.generateResponse(moderationPrompt, 'You are a strict community moderator. Output one word only.');
    if (modResult.trim().toUpperCase() === 'SPAM' || modResult.trim().toUpperCase() === 'TOXIC') {
      status = 'flagged';
    }

    // 2. Auto Tags Generator (only if tags list is empty)
    if (finalTags.length === 0) {
      const tagPrompt = `Generate a JSON array containing 3 lowercase tags for this post:
Title: ${postData.title}
Content: ${postData.content}

JSON Template: ["tag1", "tag2", "tag3"]`;
      const tagsJson = await aiService.generateJsonResponse(tagPrompt, 'You are an auto-tagger. Output JSON arrays only.');
      if (Array.isArray(tagsJson)) {
        finalTags = tagsJson;
      }
    }
  } catch (err) {
    console.error('AI post pre-processing failed, continuing without tags:', err.message);
  }

  const finalPost = {
    postId,
    title: postData.title,
    content: postData.content,
    category: postData.category || 'General',
    authorId: postData.authorId,
    authorName: postData.authorName,
    authorRole: postData.authorRole || 'student',
    tags: finalTags,
    attachments,
    likes: 0,
    comments: 0,
    bookmarks: 0,
    views: 0,
    isPinned: false,
    isLocked: false,
    isFeatured: false,
    status,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  await postsRef.doc(postId).set(finalPost);
  return finalPost;
};

/**
 * Edit a forum post (checks author ownership).
 */
const editPost = async (postId, updates, authorId, isAdmin = false) => {
  const postRef = db.collection('forumPosts').doc(postId);
  const doc = await postRef.get();

  if (!doc.exists) throw new Error('Post not found.');
  const post = doc.data();

  if (post.authorId !== authorId && !isAdmin) {
    throw new Error('Unauthorized edit request.');
  }

  const updatedFields = {
    title: updates.title || post.title,
    content: updates.content || post.content,
    category: updates.category || post.category,
    tags: updates.tags || post.tags,
    updatedAt: new Date()
  };

  await postRef.update(updatedFields);
  return { ...post, ...updatedFields };
};

/**
 * Delete a post.
 */
const deletePost = async (postId) => {
  await db.collection('forumPosts').doc(postId).update({
    status: 'deleted',
    updatedAt: new Date()
  });
  return { success: true };
};

/**
 * Fetch a post details and increment views count.
 */
const getPost = async (postId) => {
  const postRef = db.collection('forumPosts').doc(postId);
  
  // Use transaction to increment view count safely
  const updatedPost = await db.runTransaction(async (transaction) => {
    const doc = await transaction.get(postRef);
    if (!doc.exists) throw new Error('Post not found.');

    const currentViews = doc.data().views || 0;
    const nextViews = currentViews + 1;
    transaction.update(postRef, { views: nextViews });

    return { ...doc.data(), views: nextViews };
  });

  return updatedPost;
};

/**
 * List posts with dynamic filters, sorting, and pagination.
 */
const listPosts = async (options = {}) => {
  const { category, tag, search, authorId, limit = 10, offset = 0, sortBy = 'createdAt' } = options;

  let query = db.collection('forumPosts').where('status', '==', 'active');

  if (category) {
    query = query.where('category', '==', category);
  }
  if (authorId) {
    query = query.where('authorId', '==', authorId);
  }

  const snapshot = await query.get();
  let posts = snapshot.docs.map(doc => doc.data());

  // In-memory filters for advanced properties (tag lists and search matching)
  if (tag) {
    posts = posts.filter(p => p.tags && p.tags.includes(tag.toLowerCase()));
  }
  if (search) {
    const kw = search.toLowerCase();
    posts = posts.filter(p => 
      p.title.toLowerCase().includes(kw) || 
      p.content.toLowerCase().includes(kw) ||
      p.authorName.toLowerCase().includes(kw)
    );
  }

  // Handle pinned posts precedence: pinned stays on top, then sort by sortBy choice
  posts.sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;

    if (sortBy === 'likes') return b.likes - a.likes;
    if (sortBy === 'views') return b.views - a.views;
    if (sortBy === 'trending') {
      const scoreA = (a.likes * 3) + (a.comments * 5) + a.views;
      const scoreB = (b.likes * 3) + (b.comments * 5) + b.views;
      return scoreB - scoreA;
    }
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  // Apply basic offset pagination
  const paginated = posts.slice(offset, offset + limit);

  return {
    posts: paginated,
    totalCount: posts.length
  };
};

/**
 * Add a comment.
 */
const addComment = async (commentData) => {
  const commentsRef = db.collection('forumComments');
  const commentId = commentsRef.doc().id;

  const finalComment = {
    commentId,
    postId: commentData.postId,
    authorId: commentData.authorId,
    authorName: commentData.authorName,
    authorRole: commentData.authorRole || 'student',
    content: commentData.content,
    likes: 0,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const postRef = db.collection('forumPosts').doc(commentData.postId);

  await db.runTransaction(async (transaction) => {
    const postDoc = await transaction.get(postRef);
    if (!postDoc.exists) throw new Error('Post not found.');

    const currentComments = postDoc.data().comments || 0;
    transaction.update(postRef, { comments: currentComments + 1 });
    transaction.set(commentsRef.doc(commentId), finalComment);
  });

  return finalComment;
};

/**
 * Fetch comments for a post.
 */
const getPostComments = async (postId) => {
  const snapshot = await db.collection('forumComments')
    .where('postId', '==', postId)
    .get();

  const comments = snapshot.docs.map(doc => doc.data());
  // Sort client-side to avoid composite index requirement
  comments.sort((a, b) => {
    const ta = a.createdAt?._seconds || new Date(a.createdAt || 0).getTime() / 1000;
    const tb = b.createdAt?._seconds || new Date(b.createdAt || 0).getTime() / 1000;
    return ta - tb;
  });
  return comments;
};

/**
 * Delete comment.
 */
const deleteComment = async (commentId, postId) => {
  const commentRef = db.collection('forumComments').doc(commentId);
  const postRef = db.collection('forumPosts').doc(postId);

  await db.runTransaction(async (transaction) => {
    const postDoc = await transaction.get(postRef);
    if (!postDoc.exists) throw new Error('Post not found.');

    const currentComments = postDoc.data().comments || 0;
    transaction.update(postRef, { comments: Math.max(0, currentComments - 1) });
    transaction.delete(commentRef);
  });

  return { success: true };
};

/**
 * Toggle Post Like.
 */
const toggleLike = async (userId, postId) => {
  const likeId = `${userId}_${postId}`;
  const likeRef = db.collection('forumLikes').doc(likeId);
  const postRef = db.collection('forumPosts').doc(postId);

  const result = await db.runTransaction(async (transaction) => {
    const likeDoc = await transaction.get(likeRef);
    const postDoc = await transaction.get(postRef);
    if (!postDoc.exists) throw new Error('Post not found.');

    const currentLikes = postDoc.data().likes || 0;
    
    if (likeDoc.exists) {
      // Unlike
      transaction.delete(likeRef);
      transaction.update(postRef, { likes: Math.max(0, currentLikes - 1) });
      return { liked: false };
    } else {
      // Like
      transaction.set(likeRef, { userId, postId, createdAt: new Date() });
      transaction.update(postRef, { likes: currentLikes + 1 });
      return { liked: true };
    }
  });

  return result;
};

/**
 * Toggle Post Bookmark.
 */
const toggleBookmark = async (userId, postId) => {
  const bookmarkId = `${userId}_${postId}`;
  const bookmarkRef = db.collection('forumBookmarks').doc(bookmarkId);
  const postRef = db.collection('forumPosts').doc(postId);

  const result = await db.runTransaction(async (transaction) => {
    const bookmarkDoc = await transaction.get(bookmarkRef);
    const postDoc = await transaction.get(postRef);
    if (!postDoc.exists) throw new Error('Post not found.');

    const currentBookmarks = postDoc.data().bookmarks || 0;

    if (bookmarkDoc.exists) {
      // Remove Bookmark
      transaction.delete(bookmarkRef);
      transaction.update(postRef, { bookmarks: Math.max(0, currentBookmarks - 1) });
      return { bookmarked: false };
    } else {
      // Add Bookmark
      transaction.set(bookmarkRef, { userId, postId, createdAt: new Date() });
      transaction.update(postRef, { bookmarks: currentBookmarks + 1 });
      return { bookmarked: true };
    }
  });

  return result;
};

/**
 * Report a post.
 */
const reportPost = async (reportData) => {
  const reportsRef = db.collection('forumReports');
  const reportId = reportsRef.doc().id;

  const finalReport = {
    reportId,
    postId: reportData.postId,
    reportedBy: reportData.reportedBy,
    reason: reportData.reason,
    status: 'pending',
    createdAt: new Date(),
    resolvedBy: null,
    resolvedAt: null
  };

  await reportsRef.doc(reportId).set(finalReport);
  return finalReport;
};

module.exports = {
  createPost,
  editPost,
  deletePost,
  getPost,
  listPosts,
  addComment,
  getPostComments,
  deleteComment,
  toggleLike,
  toggleBookmark,
  reportPost
};
