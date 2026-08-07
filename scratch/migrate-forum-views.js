const fs = require('fs');
const path = require('path');

const createPostPath = path.join(__dirname, '../views/forum/create-post.ejs');
const editPostPath = path.join(__dirname, '../views/forum/edit-post.ejs');
const indexPath = path.join(__dirname, '../views/forum/index.ejs');

const ncertCategoriesHtml = `                <select class="form-select bg-light border-0 py-2.5 small" id="category" name="category" required>
                  <option value="Physics">Physics</option>
                  <option value="Chemistry">Chemistry</option>
                  <option value="Maths">Maths</option>
                  <option value="Biology">Biology</option>
                  <option value="English">English</option>
                  <option value="Computer Science">Computer Science</option>
                  <option value="General Doubts" selected>General Doubts</option>
                  <option value="Support">Support</option>
                  <% if (userDoc.role === 'teacher' || userDoc.role === 'admin') { %>
                    <option value="Announcements">Announcements</option>
                  <% } %>
                </select>`;

// 1. Update views/forum/create-post.ejs
if (fs.existsSync(createPostPath)) {
  let content = fs.readFileSync(createPostPath, 'utf8');
  content = content.replace(/Compose Discussion/g, 'Compose Academic Doubt');
  content = content.replace(/Share local eco audits or post questions about environmental challenges\./g, 'Ask questions or post academic discussions.');
  
  const selectStart = content.indexOf('<select');
  const selectEnd = content.indexOf('</select>') + 9;
  if (selectStart !== -1 && selectEnd !== -1) {
    content = content.substring(0, selectStart) + ncertCategoriesHtml + content.substring(selectEnd);
  }
  
  fs.writeFileSync(createPostPath, content, 'utf8');
  console.log('✔ Updated create-post.ejs categories');
}

// 2. Update views/forum/edit-post.ejs
if (fs.existsSync(editPostPath)) {
  let content = fs.readFileSync(editPostPath, 'utf8');
  content = content.replace(/Edit Discussion/g, 'Edit Academic Doubt');
  
  const selectStart = content.indexOf('<select');
  const selectEnd = content.indexOf('</select>') + 9;
  if (selectStart !== -1 && selectEnd !== -1) {
    content = content.substring(0, selectStart) + ncertCategoriesHtml + content.substring(selectEnd);
  }
  
  fs.writeFileSync(editPostPath, content, 'utf8');
  console.log('✔ Updated edit-post.ejs categories');
}

// 3. Update views/forum/index.ejs category list cards
if (fs.existsSync(indexPath)) {
  let content = fs.readFileSync(indexPath, 'utf8');
  content = content.replace(/Community Forum/g, 'Academic Discussion Board');
  content = content.replace(/Collaborate with peers, ask questions, and share environmental ideas\./g, 'Collaborate with classmates and clear your doubts.');
  
  // Replace sidebar category list with NCERT categories
  const catListStart = content.indexOf('<div class="list-group list-group-flush rounded-4 shadow-sm overflow-hidden">');
  const catListEnd = content.indexOf('</div>', catListStart) + 6;
  
  const newCatList = `<div class="list-group list-group-flush rounded-4 shadow-sm overflow-hidden">
            <a href="/forum" class="list-group-item list-group-item-action <%= !category ? 'active bg-primary' : '' %> py-3 border-0">
              <i class="bi bi-chat-left-text me-2"></i> All Doubts
            </a>
            <a href="/forum?category=Physics" class="list-group-item list-group-item-action <%= category === 'Physics' ? 'active bg-primary' : '' %> py-3 border-0">
              Physics
            </a>
            <a href="/forum?category=Chemistry" class="list-group-item list-group-item-action <%= category === 'Chemistry' ? 'active bg-primary' : '' %> py-3 border-0">
              Chemistry
            </a>
            <a href="/forum?category=Maths" class="list-group-item list-group-item-action <%= category === 'Maths' ? 'active bg-primary' : '' %> py-3 border-0">
              Mathematics
            </a>
            <a href="/forum?category=Biology" class="list-group-item list-group-item-action <%= category === 'Biology' ? 'active bg-primary' : '' %> py-3 border-0">
              Biology
            </a>
            <a href="/forum?category=English" class="list-group-item list-group-item-action <%= category === 'English' ? 'active bg-primary' : '' %> py-3 border-0">
              English
            </a>
            <a href="/forum?category=Computer%20Science" class="list-group-item list-group-item-action <%= category === 'Computer Science' ? 'active bg-primary' : '' %> py-3 border-0">
              Computer Science
            </a>
            <a href="/forum?category=General%20Doubts" class="list-group-item list-group-item-action <%= category === 'General Doubts' ? 'active bg-primary' : '' %> py-3 border-0">
              General Doubts
            </a>
            <a href="/forum?category=Announcements" class="list-group-item list-group-item-action <%= category === 'Announcements' ? 'active bg-primary' : '' %> py-3 border-0">
              Announcements
            </a>
          </div>`;
          
  if (catListStart !== -1) {
    // Locate the correct closing tag of list-group
    let closeIndex = catListStart;
    let openCount = 0;
    while (closeIndex < content.length) {
      if (content.substring(closeIndex, closeIndex + 4) === '<div') {
        openCount++;
      } else if (content.substring(closeIndex, closeIndex + 6) === '</div>') {
        openCount--;
        if (openCount === 0) {
          closeIndex += 6;
          break;
        }
      }
      closeIndex++;
    }
    content = content.substring(0, catListStart) + newCatList + content.substring(closeIndex);
  }
  
  fs.writeFileSync(indexPath, content, 'utf8');
  console.log('✔ Updated index.ejs category navigation list');
}
