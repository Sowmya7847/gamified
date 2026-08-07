import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getFirestore, collection, doc, setDoc, onSnapshot, getDocs, deleteDoc, writeBatch } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-storage.js";

// We need to fetch the Firebase config from the server or assume it's globally available.
// Let's fetch it if not present.
let db, storage;
let canvas;
let isDrawingMode = false;
let currentTool = 'select';
let activePageId = window.WB_CONFIG.activePageId;
const { boardId, isTeacher, userId, allowStudentEditing } = window.WB_CONFIG;
const canEdit = isTeacher || allowStudentEditing;

let unsubscribeSnapshot = null;
let ignoreNextFirestoreUpdate = false;
const localChangeQueue = new Set(); // track IDs of objects we just modified

async function initFirebase() {
  const res = await fetch('/auth/firebase-config');
  if (res.ok) {
    const config = await res.json();
    const app = initializeApp(config);
    db = getFirestore(app);
    storage = getStorage(app);
    initCanvas();
  } else {
    // Fallback config if endpoint doesn't exist
    alert("Could not load Firebase config");
  }
}

console.log("WHITEBOARD JS LOADED");

function initCanvas() {
  const canvasElement = document.getElementById("whiteboardCanvas");
  if (!canvasElement) {
    console.error("Canvas element missing");
    return;
  }

  canvas = new fabric.Canvas("whiteboardCanvas", {
    width: 1200,
    height: 700,
    backgroundColor: "#ffffff",
    isDrawingMode: false,
    selection: canEdit
  });
  console.log("FABRIC INITIALIZED");

  // Resize handling
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  setupTools();
  setupEvents();
  
  // Load objects and start listening
  listenToFirestore();
}

function resizeCanvas() {
  const wrapper = document.getElementById('canvas-wrapper');
  canvas.setWidth(wrapper.clientWidth);
  canvas.setHeight(wrapper.clientHeight);
  canvas.renderAll();
}

// ---------------------------------------------------------
// FIRESTORE SYNCHRONIZATION
// ---------------------------------------------------------

function getObjectsRef() {
  return collection(db, `whiteboards/${boardId}/pages/${activePageId}/objects`);
}

function listenToFirestore() {
  if (unsubscribeSnapshot) {
    unsubscribeSnapshot();
  }

  const objectsRef = getObjectsRef();
  
  unsubscribeSnapshot = onSnapshot(objectsRef, (snapshot) => {
    snapshot.docChanges().forEach((change) => {
      const data = change.doc.data();
      const objectId = change.doc.id;

      if (localChangeQueue.has(objectId)) {
        // We originated this change, ignore the echo back unless it's a delete (which shouldn't happen immediately)
        if (change.type !== 'removed') {
           // We can remove it from queue after a short delay or immediately, but let's just clear it after saving
           return;
        }
      }

      if (change.type === 'added' || change.type === 'modified') {
        applyRemoteObject(objectId, data);
      }
      
      if (change.type === 'removed') {
        removeRemoteObject(objectId);
      }
    });
  }, (error) => {
    console.error("Firestore Error:", error);
  });
}

function applyRemoteObject(objectId, data) {
  const existingObj = canvas.getObjects().find(o => o.id === objectId);
  
  fabric.util.enlivense(JSON.parse(data.objectData), (enlivenedObjects) => {
    const obj = enlivenedObjects[0];
    if (existingObj) {
      existingObj.set(obj.toObject());
      existingObj.setCoords();
    } else {
      obj.set({ id: objectId });
      canvas.add(obj);
    }
    canvas.renderAll();
  });
}

function removeRemoteObject(objectId) {
  const existingObj = canvas.getObjects().find(o => o.id === objectId);
  if (existingObj) {
    canvas.remove(existingObj);
    canvas.renderAll();
  }
}

async function saveObjectToFirestore(fabricObj) {
  if (!canEdit) return;
  if (!fabricObj.id) {
    fabricObj.id = 'wb_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }
  
  const objData = JSON.stringify([fabricObj.toJSON(['id'])]);
  const docRef = doc(getObjectsRef(), fabricObj.id);
  
  localChangeQueue.add(fabricObj.id);
  
  try {
    await setDoc(docRef, {
      type: fabricObj.type,
      objectData: objData,
      createdBy: userId,
      updatedAt: new Date()
    });
    // Remove from queue after a brief delay so echoes are ignored
    setTimeout(() => localChangeQueue.delete(fabricObj.id), 2000);
  } catch (e) {
    console.error("Save failed:", e);
    localChangeQueue.delete(fabricObj.id);
  }
}

async function deleteObjectFromFirestore(objectId) {
  if (!canEdit) return;
  localChangeQueue.add(objectId);
  try {
    const docRef = doc(getObjectsRef(), objectId);
    await deleteDoc(docRef);
    setTimeout(() => localChangeQueue.delete(objectId), 2000);
  } catch (e) {
    console.error("Delete failed:", e);
    localChangeQueue.delete(objectId);
  }
}


// ---------------------------------------------------------
// FABRIC EVENTS
// ---------------------------------------------------------

function setupEvents() {
  canvas.on("object:added", async(e)=>{
    console.log("OBJECT ADDED", e.target);
  });

  canvas.on('path:created', (e) => {
    if (!canEdit) return;
    saveObjectToFirestore(e.path);
  });

  canvas.on('object:modified', (e) => {
    if (!canEdit) return;
    const obj = e.target;
    if (obj.type === 'activeSelection') {
      obj.getObjects().forEach(o => saveObjectToFirestore(o));
    } else {
      saveObjectToFirestore(obj);
    }
  });

  canvas.on('mouse:down', (e) => {
    if (!canEdit) return;
    
    if (currentTool === 'eraser') {
      const target = canvas.findTarget(e.e);
      if (target) {
        if (target.type === 'activeSelection') {
          target.getObjects().forEach(o => {
            canvas.remove(o);
            deleteObjectFromFirestore(o.id);
          });
          canvas.discardActiveObject();
        } else {
          canvas.remove(target);
          deleteObjectFromFirestore(target.id);
        }
      }
    } else if (currentTool === 'text') {
      if (!e.target) {
        const text = new fabric.IText(
          "Hello",
          {
            left: 100,
            top: 100
          }
        );
        canvas.add(text);
        saveObjectToFirestore(text);
        setTool('select');
      }
    }
  });

  // Pan and Zoom
  canvas.on('mouse:wheel', function(opt) {
    var delta = opt.e.deltaY;
    var zoom = canvas.getZoom();
    zoom *= 0.999 ** delta;
    if (zoom > 20) zoom = 20;
    if (zoom < 0.1) zoom = 0.1;
    canvas.zoomToPoint({ x: opt.e.offsetX, y: opt.e.offsetY }, zoom);
    opt.e.preventDefault();
    opt.e.stopPropagation();
    updateZoomDisplay();
  });
}

// ---------------------------------------------------------
// TOOLBAR & TOOLS
// ---------------------------------------------------------

function setupTools() {
  const tools = ['select', 'pen', 'highlighter', 'eraser', 'text'];
  tools.forEach(tool => {
    document.getElementById(`btn-${tool}`).addEventListener('click', () => setTool(tool));
  });

  // Shapes
  document.getElementById('btn-shapes').addEventListener('click', () => {
    const opts = document.getElementById('shape-options');
    opts.style.setProperty('display', opts.style.display === 'none' ? 'flex' : 'none', 'important');
    document.getElementById('tool-options').style.display = 'flex';
  });

  document.getElementById('shape-rect').addEventListener('click', () => addShape('rect'));
  document.getElementById('shape-circle').addEventListener('click', () => addShape('circle'));
  document.getElementById('shape-line').addEventListener('click', () => addShape('line'));
  document.getElementById('shape-arrow').addEventListener('click', () => addShape('arrow'));
  
  // Sticky
  document.getElementById('btn-sticky').addEventListener('click', addSticky);

  // Color selection
  document.querySelectorAll('.color-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      updateBrush();
      
      const activeObj = canvas.getActiveObject();
      if (activeObj) {
        if (activeObj.type === 'path' || activeObj.type === 'line') {
          activeObj.set('stroke', e.target.dataset.color);
        } else if (activeObj.type === 'i-text') {
          activeObj.set('fill', e.target.dataset.color);
        } else {
          activeObj.set('fill', e.target.dataset.color);
        }
        canvas.renderAll();
        saveObjectToFirestore(activeObj);
      }
    });
  });

  // Brush size
  document.getElementById('brush-size').addEventListener('input', updateBrush);

  // Image Upload
  document.getElementById('btn-image').addEventListener('click', () => {
    document.getElementById('image-upload-input').click();
  });

  document.getElementById('image-upload-input').addEventListener('change', handleImageUpload);

  // Zoom controls
  document.getElementById('btn-zoom-in')?.addEventListener('click', () => {
    canvas.setZoom(canvas.getZoom() * 1.2);
    updateZoomDisplay();
  });
  document.getElementById('btn-zoom-out')?.addEventListener('click', () => {
    canvas.setZoom(canvas.getZoom() / 1.2);
    updateZoomDisplay();
  });
  document.getElementById('btn-zoom-reset')?.addEventListener('click', () => {
    canvas.setZoom(1);
    canvas.absolutePan({x:0,y:0});
    updateZoomDisplay();
  });

  // Top Bar Teacher Actions
  document.getElementById('btn-save')?.addEventListener('click', async () => {
    const btn = document.getElementById('btn-save');
    btn.innerText = 'Saving...';
    try {
      await fetch(`/teacher/whiteboard/${boardId}/save`, { method: 'POST' });
      document.getElementById('save-status').innerText = 'Saved ✓';
    } catch(e) {
      alert('Save failed');
    } finally {
      btn.innerText = 'Save';
    }
  });

  document.getElementById('btn-clear-page')?.addEventListener('click', async () => {
    if(confirm('Clear this page entirely?')) {
      await fetch(`/teacher/whiteboard/${boardId}/clear`, {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ pageId: activePageId })
      });
      canvas.clear();
    }
  });

  if (!canEdit) {
    document.querySelector('.toolbar').style.display = 'none';
  }
}

function updateZoomDisplay() {
  const lvl = document.getElementById('zoom-level');
  if(lvl) lvl.innerText = Math.round(canvas.getZoom() * 100) + '%';
}

function setTool(tool) {
  if (!canEdit) return;
  currentTool = tool;
  
  // UI updates
  document.querySelectorAll('.toolbar-btn').forEach(btn => btn.classList.remove('active'));
  document.getElementById(`btn-${tool}`)?.classList.add('active');

  const toolOpts = document.getElementById('tool-options');
  const shapeOpts = document.getElementById('shape-options');
  
  if (['pen', 'highlighter'].includes(tool)) {
    toolOpts.style.display = 'flex';
    shapeOpts.style.setProperty('display', 'none', 'important');
    canvas.isDrawingMode = true;
    updateBrush();
  } else if (tool === 'eraser') {
    toolOpts.style.display = 'none';
    canvas.isDrawingMode = false;
    canvas.selection = false;
    canvas.defaultCursor = 'crosshair';
  } else if (tool === 'text') {
    toolOpts.style.display = 'flex';
    shapeOpts.style.setProperty('display', 'none', 'important');
    canvas.isDrawingMode = false;
    canvas.selection = true;
    canvas.defaultCursor = 'text';
  } else {
    // Select
    toolOpts.style.display = 'none';
    canvas.isDrawingMode = false;
    canvas.selection = true;
    canvas.defaultCursor = 'default';
  }
}

function updateBrush() {
  if (!canvas.isDrawingMode) return;
  const color = document.querySelector('.color-btn.active')?.dataset.color || '#000000';
  const size = parseInt(document.getElementById('brush-size')?.value || 3, 10);
  
  canvas.freeDrawingBrush = new fabric.FreeDrawingBrush(canvas);
  canvas.freeDrawingBrush.color = currentTool === 'highlighter' ? hexToRgbA(color, 0.3) : color;
  canvas.freeDrawingBrush.width = currentTool === 'highlighter' ? size * 3 : size;
  
  // As requested in step 5 explicitly
  if (currentTool === 'pen') {
    canvas.isDrawingMode = true;
    canvas.freeDrawingBrush.width = 3;
    canvas.freeDrawingBrush.color = "#000000";
  }
}

function hexToRgbA(hex, alpha){
    let c;
    if(/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)){
        c= hex.substring(1).split('');
        if(c.length== 3){
            c= [c[0], c[0], c[1], c[1], c[2], c[2]];
        }
        c= '0x'+c.join('');
        return 'rgba('+[(c>>16)&255, (c>>8)&255, c&255].join(',')+','+alpha+')';
    }
    return `rgba(0,0,0,${alpha})`;
}

function addShape(type) {
  const color = document.querySelector('.color-btn.active')?.dataset.color || 'red';
  let obj;
  const center = canvas.getCenter();

  if (type === 'rect') {
    canvas.add(new fabric.Rect({
      left: 100,
      top: 100,
      width: 100,
      height: 100,
      fill: "red"
    }));
    return; // Exit as requested in step 5
  } else if (type === 'circle') {
    obj = new fabric.Circle({ left: center.left, top: center.top, radius: 50, fill: color });
  } else if (type === 'line') {
    obj = new fabric.Line([50, 50, 200, 50], { left: center.left, top: center.top, stroke: color, strokeWidth: 4 });
  } else if (type === 'arrow') {
    // Simple triangle arrow
    obj = new fabric.Triangle({ left: center.left, top: center.top, width: 40, height: 60, fill: color, angle: 90 });
  }
  
  if (obj) {
    canvas.add(obj);
    canvas.setActiveObject(obj);
    saveObjectToFirestore(obj);
    setTool('select');
  }
}

function addSticky() {
  const center = canvas.getCenter();
  const color = '#fef08a'; // yellow sticky
  
  const rect = new fabric.Rect({
    width: 200, height: 200, fill: color, rx: 5, ry: 5,
    shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.1)', blur: 10, offsetX: 2, offsetY: 2 })
  });
  
  const text = new fabric.IText('Note', {
    fontFamily: 'Inter', fontSize: 20, fill: '#1e293b',
    left: 20, top: 20, width: 160
  });

  const group = new fabric.Group([rect, text], {
    left: center.left, top: center.top
  });
  
  canvas.add(group);
  canvas.setActiveObject(group);
  saveObjectToFirestore(group);
  setTool('select');
}

async function handleImageUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) return alert('File too large (max 5MB)');

  const ext = file.name.split('.').pop();
  const filename = `${Date.now()}_${Math.random().toString(36).substr(2,9)}.${ext}`;
  const storageRef = ref(storage, `whiteboards/${boardId}/images/${userId}/${filename}`);
  
  try {
    const snapshot = await uploadBytes(storageRef, file);
    const url = await getDownloadURL(snapshot.ref);
    
    fabric.Image.fromURL(url, (img) => {
      img.scaleToWidth(300);
      canvas.add(img);
      canvas.centerObject(img);
      canvas.setActiveObject(img);
      saveObjectToFirestore(img);
    }, { crossOrigin: 'anonymous' });
  } catch (error) {
    console.error(error);
    alert('Upload failed');
  }
}

// ---------------------------------------------------------
// UNDO / REDO
// ---------------------------------------------------------
let historyStack = [];
let redoStack = [];
let isHistoryAction = false;

function saveHistory(action, objectId, data) {
  if(isHistoryAction) return;
  historyStack.push({ action, objectId, data });
  redoStack = []; // Clear redo stack on new action
}

document.getElementById('btn-undo')?.addEventListener('click', () => {
  if(historyStack.length === 0) return;
  const last = historyStack.pop();
  redoStack.push(last);
  isHistoryAction = true;
  
  if (last.action === 'add') {
    deleteObjectFromFirestore(last.objectId);
    removeRemoteObject(last.objectId);
  } else if (last.action === 'remove') {
    saveObjectToFirestore(last.data); // Assuming data is fabricObj
    applyRemoteObject(last.objectId, { objectData: JSON.stringify([last.data.toJSON(['id'])]) });
  } else if (last.action === 'modify') {
    saveObjectToFirestore(last.data.old);
    applyRemoteObject(last.objectId, { objectData: JSON.stringify([last.data.old.toJSON(['id'])]) });
  }
  
  isHistoryAction = false;
});

document.getElementById('btn-redo')?.addEventListener('click', () => {
  if(redoStack.length === 0) return;
  const next = redoStack.pop();
  historyStack.push(next);
  isHistoryAction = true;
  
  if (next.action === 'add') {
    saveObjectToFirestore(next.data);
    applyRemoteObject(next.objectId, { objectData: JSON.stringify([next.data.toJSON(['id'])]) });
  } else if (next.action === 'remove') {
    deleteObjectFromFirestore(next.objectId);
    removeRemoteObject(next.objectId);
  } else if (next.action === 'modify') {
    saveObjectToFirestore(next.data.new);
    applyRemoteObject(next.objectId, { objectData: JSON.stringify([next.data.new.toJSON(['id'])]) });
  }
  
  isHistoryAction = false;
});

// We must patch events to record history
canvas.on('object:added', (e) => {
  if (!isHistoryAction && e.target && e.target.id && !localChangeQueue.has(e.target.id)) {
     // Local object added directly by user interaction
  }
});

// ---------------------------------------------------------
// PAGE MANAGEMENT
// ---------------------------------------------------------
document.getElementById('btn-add-page')?.addEventListener('click', async () => {
  if (!canEdit) return;
  try {
    const pageId = 'page_' + Date.now();
    await setDoc(doc(db, `whiteboards/${boardId}/pages`, pageId), {
      title: `Page ${document.getElementById('page-select').options.length + 1}`,
      order: document.getElementById('page-select').options.length + 1,
      createdAt: new Date()
    });
    
    // Switch to it
    await fetch(`/teacher/whiteboard/${boardId}/save`, {
      method: 'POST', headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ activePageId: pageId })
    });
    window.location.reload();
  } catch (e) {
    console.error("Add page failed", e);
  }
});

async function loadPages() {
  const pagesSnapshot = await getDocs(collection(db, `whiteboards/${boardId}/pages`));
  const select = document.getElementById('page-select');
  select.innerHTML = '';
  
  let pages = [];
  pagesSnapshot.forEach(d => pages.push({id: d.id, ...d.data()}));
  pages.sort((a,b) => a.order - b.order);
  
  pages.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.title;
    if(p.id === activePageId) opt.selected = true;
    select.appendChild(opt);
  });
  
  select.addEventListener('change', async (e) => {
    if (canEdit) {
      await fetch(`/teacher/whiteboard/${boardId}/save`, {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ activePageId: e.target.value })
      });
      window.location.reload();
    } else {
      // Student just views this page
      activePageId = e.target.value;
      canvas.clear();
      listenToFirestore();
    }
  });
}

// ---------------------------------------------------------
// INIT
// ---------------------------------------------------------
initFirebase();
loadPages();

