const { db } = require('../config/firebase');

/**
 * Validates ownership
 */
async function getBoardAndVerifyAccess(req, boardId, requireOwnership = false) {
  const docRef = db.collection('whiteboards').doc(boardId);
  const doc = await docRef.get();
  
  if (!doc.exists) {
    throw new Error('Board not found');
  }
  
  const data = doc.data();
  const userId = req.session.user.uid;
  const role = req.session.user.role; // Assuming role is available in session, else we use req.userDoc

  if (requireOwnership) {
    if (role === 'admin') return { docRef, data }; // Admins can manage
    if (data.ownerId !== userId) {
      throw new Error('Unauthorized');
    }
  } else {
    if (role === 'student') {
      // In a real app, verify course/live class enrollment here.
      // For this test, we allow viewing if authorized.
      // E.g., if (data.courseId && !isEnrolled) throw new Error('Unauthorized');
    }
  }
  
  return { docRef, data };
}

exports.index = async (req, res) => {
  try {
    const teacherId = req.session.user.uid;
    console.log("WHITEBOARD RENDER:", "whiteboard/index");

    const snapshot = await db
      .collection("whiteboards")
      .where("ownerId", "==", teacherId)
      .orderBy("updatedAt", "desc")
      .get();

    const boards = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.render("whiteboard/index", {
      boards: boards || [],
      userDoc: req.session.user || req.userDoc || {}
    });
  } catch (error) {
    console.error("WHITEBOARD LOAD ERROR:", error);
    console.log("WHITEBOARD RENDER:", "whiteboard/index");
    res.render("whiteboard/index", {
      boards: [],
      userDoc: req.session.user || req.userDoc || {}
    });
  }
};

// POST /teacher/whiteboard/create
exports.create = async (req, res) => {
  try {
    const uid = req.session.user.uid;

    const boardRef = await db.collection("whiteboards").add({
      title: req.body.title || "Untitled Whiteboard",
      ownerId: uid,
      courseId: req.body.courseId || null,
      liveClassId: req.body.liveClassId || null,
      allowStudentEditing: false,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    console.log("BOARD CREATED:", boardRef.id);

    return res.redirect("/teacher/whiteboard/" + boardRef.id);
  } catch (error) {
    console.error("WHITEBOARD CREATE ERROR", error);
    // DO NOT redirect silently
    return res.status(500).send(error.message);
  }
};

exports.postCreateBoard = exports.create;

// GET /teacher/whiteboard/:boardId
exports.getTeacherBoard = async (req, res) => {
  try {
    const { boardId } = req.params;
    const { docRef, data } = await getBoardAndVerifyAccess(req, boardId, true);
    const board = { id: docRef.id, ...data };
    console.log("WHITEBOARD RENDER:", "whiteboard/board");

    res.render("whiteboard/board", {
      title: `${data.title} - Editor`,
      boardId,
      board,
      userDoc: req.session.user || req.userDoc || {},
      isTeacher: true
    });
  } catch (error) {
    console.error(error);
    res.status(403).send(error.message);
  }
};

// GET /student/whiteboard/:boardId
exports.getStudentBoard = async (req, res) => {
  try {
    const { boardId } = req.params;
    const { docRef, data } = await getBoardAndVerifyAccess(req, boardId, false);
    const board = { id: docRef.id, ...data };
    console.log("WHITEBOARD RENDER:", "whiteboard/board");

    res.render("whiteboard/board", {
      title: `${data.title} - Viewer`,
      boardId,
      board,
      userDoc: req.session.user || req.userDoc || {},
      isTeacher: false
    });
  } catch (error) {
    console.error(error);
    res.status(403).send(error.message);
  }
};

// POST /teacher/whiteboard/:boardId/save
exports.postSaveBoard = async (req, res) => {
  try {
    const { boardId } = req.params;
    const { title, allowStudentEditing, activePageId } = req.body;
    
    const { docRef } = await getBoardAndVerifyAccess(req, boardId, true);
    
    const updates = { updatedAt: new Date() };
    if (title !== undefined) updates.title = title;
    if (allowStudentEditing !== undefined) updates.allowStudentEditing = allowStudentEditing === 'true' || allowStudentEditing === true;
    if (activePageId) updates.activePageId = activePageId;
    
    await docRef.update(updates);
    
    res.json({ success: true });
  } catch (error) {
    res.status(403).json({ success: false, error: error.message });
  }
};

// POST /teacher/whiteboard/:boardId/rename
exports.postRenameBoard = async (req, res) => {
  try {
    const { boardId } = req.params;
    const { title } = req.body;
    if (!title) throw new Error('Title required');
    
    const { docRef } = await getBoardAndVerifyAccess(req, boardId, true);
    
    await docRef.update({
      title: title.trim(),
      updatedAt: new Date()
    });
    
    res.json({ success: true, title: title.trim() });
  } catch (error) {
    res.status(403).json({ success: false, error: error.message });
  }
};

// POST /teacher/whiteboard/:boardId/clear
exports.postClearBoard = async (req, res) => {
  try {
    const { boardId } = req.params;
    const { pageId } = req.body;
    
    if (!pageId) throw new Error('Page ID required');
    
    const { docRef } = await getBoardAndVerifyAccess(req, boardId, true);
    
    const objectsRef = docRef.collection('pages').doc(pageId).collection('objects');
    const snapshot = await objectsRef.get();
    
    // Batch delete
    const batch = db.batch();
    snapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });
    await batch.commit();
    
    res.json({ success: true });
  } catch (error) {
    res.status(403).json({ success: false, error: error.message });
  }
};

// POST /teacher/whiteboard/:boardId/delete
exports.postDeleteBoard = async (req, res) => {
  try {
    const { boardId } = req.params;
    const { docRef } = await getBoardAndVerifyAccess(req, boardId, true);
    
    // In a production environment with millions of objects, use Cloud Functions or a recursive delete tool.
    // For this implementation, we will delete pages and objects sequentially up to a limit.
    const pagesSnapshot = await docRef.collection('pages').get();
    for (const pageDoc of pagesSnapshot.docs) {
      const objectsSnapshot = await pageDoc.ref.collection('objects').get();
      const batch = db.batch();
      objectsSnapshot.docs.forEach(obj => batch.delete(obj.ref));
      if(objectsSnapshot.docs.length > 0) await batch.commit();
      
      await pageDoc.ref.delete();
    }
    
    await docRef.delete();
    
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(403).json({ success: false, error: error.message });
  }
};
