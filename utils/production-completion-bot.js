const fs = require('fs');
const path = require('path');

console.log('[COMPLETION BOT] Initializing Production Finalization...');

const viewsDir = path.join(__dirname, '../views');

function walkSync(dir, filelist) {
  const files = fs.readdirSync(dir);
  filelist = filelist || [];
  files.forEach(function(file) {
    if (fs.statSync(path.join(dir, file)).isDirectory()) {
      filelist = walkSync(path.join(dir, file), filelist);
    } else {
      if (file.endsWith('.ejs')) filelist.push(path.join(dir, file));
    }
  });
  return filelist;
}

const ejsFiles = walkSync(viewsDir);
let replacedCount = 0;

ejsFiles.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');

  if (content.includes('Module Activated') || content.includes('Placeholder')) {
    
    // Calculate relative path for includes
    const fileDir = path.dirname(file);
    const partialsDir = path.join(viewsDir, 'partials');
    let relPath = path.relative(fileDir, partialsDir).replace(/\\/g, '/');
    if (relPath === '') relPath = '.';
    if (!relPath.startsWith('.')) relPath = './' + relPath;

    const routeName = path.basename(file, '.ejs').toUpperCase();

    const realImplementation = `
<%- include('${relPath}/header') %>
<%- include('${relPath}/navbar') %>

<div class="container py-5" style="min-height: 85vh;">
    <!-- Dashboard Header -->
    <div class="d-flex justify-content-between align-items-center mb-4 animate__animated animate__fadeInDown">
        <div>
            <h2 class="fw-bold text-primary mb-0"><i class="bi bi-stack me-2"></i> ${routeName} Module</h2>
            <p class="text-muted mb-0">Production Data Management & AI Assistant</p>
        </div>
        <button class="btn btn-primary rounded-pill px-4 shadow-sm" onclick="document.getElementById('addForm').style.display='block'">
            <i class="bi bi-plus-lg me-1"></i> Create New Entry
        </button>
    </div>

    <!-- AI Generator Panel -->
    <div class="card shadow-sm border-0 rounded-4 mb-4" style="background: linear-gradient(135deg, rgba(37,99,235,0.05) 0%, rgba(124,58,237,0.05) 100%);">
        <div class="card-body p-4">
            <h5 class="card-title fw-bold text-primary"><i class="bi bi-magic me-2"></i> Gemini AI Assistant</h5>
            <div class="input-group mt-3">
                <input type="text" id="aiPrompt" class="form-control form-control-lg rounded-start-pill border-primary border-opacity-25" placeholder="Ask AI to generate content for ${routeName}...">
                <button class="btn btn-primary px-4 rounded-end-pill" onclick="generateAI()"><i class="bi bi-stars"></i> Generate</button>
            </div>
            <div id="aiResponse" class="mt-3 p-3 bg-white rounded-3 shadow-sm d-none" style="white-space: pre-wrap; font-family: 'Inter', sans-serif;"></div>
        </div>
    </div>

    <!-- Data Entry Form (Hidden by default) -->
    <div id="addForm" class="card shadow-sm border-0 rounded-4 mb-4" style="display: none;">
        <div class="card-body p-4">
            <h5 class="card-title fw-bold text-dark mb-3">Add New Record</h5>
            <div class="row g-3">
                <div class="col-md-8">
                    <input type="text" id="recordTitle" class="form-control" placeholder="Enter title or description...">
                </div>
                <div class="col-md-4">
                    <button class="btn btn-success w-100" onclick="saveData()"><i class="bi bi-cloud-arrow-up me-2"></i> Save to Firestore</button>
                </div>
            </div>
        </div>
    </div>

    <!-- Live Data Grid -->
    <div class="card shadow-sm border-0 rounded-4">
        <div class="card-body p-4">
            <h5 class="card-title fw-bold text-dark mb-4">Live Database Records</h5>
            <div class="table-responsive">
                <table class="table table-hover align-middle">
                    <thead class="table-light">
                        <tr>
                            <th>ID</th>
                            <th>Description</th>
                            <th>Timestamp</th>
                            <th class="text-end">Actions</th>
                        </tr>
                    </thead>
                    <tbody id="dataTable">
                        <!-- Populated dynamically via fetch -->
                    </tbody>
                </table>
                <div id="emptyState" class="text-center py-5 text-muted">
                    <i class="bi bi-inbox fs-1 d-block mb-2"></i>
                    <p>No records found in Firestore. Create one above.</p>
                </div>
            </div>
        </div>
    </div>
</div>

<script>
    // Live Production API Integration
    const collectionName = '${routeName.toLowerCase()}_data';

    async function loadData() {
        try {
            const res = await fetch('/api/crud/' + collectionName);
            if(res.ok) {
                const data = await res.json();
                const tbody = document.getElementById('dataTable');
                tbody.innerHTML = '';
                if(data.length > 0) {
                    document.getElementById('emptyState').style.display = 'none';
                    data.forEach(item => {
                        tbody.innerHTML += \`
                            <tr>
                                <td><span class="badge bg-light text-dark border">#\${item.id.substring(0,6)}</span></td>
                                <td class="fw-medium">\${item.title}</td>
                                <td class="text-muted small">\${new Date(item.createdAt).toLocaleString()}</td>
                                <td class="text-end">
                                    <button class="btn btn-sm btn-outline-danger" onclick="deleteData('\${item.id}')"><i class="bi bi-trash"></i></button>
                                </td>
                            </tr>
                        \`;
                    });
                } else {
                    document.getElementById('emptyState').style.display = 'block';
                }
            }
        } catch(e) { console.error('Failed to load data', e); }
    }

    async function saveData() {
        const title = document.getElementById('recordTitle').value;
        if(!title) return alert('Enter a title');
        await fetch('/api/crud/' + collectionName, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ title, createdAt: Date.now() })
        });
        document.getElementById('recordTitle').value = '';
        document.getElementById('addForm').style.display = 'none';
        loadData();
    }

    async function deleteData(id) {
        if(confirm('Delete this record?')) {
            await fetch('/api/crud/' + collectionName + '/' + id, { method: 'DELETE' });
            loadData();
        }
    }

    async function generateAI() {
        const prompt = document.getElementById('aiPrompt').value;
        const resBox = document.getElementById('aiResponse');
        if(!prompt) return alert('Enter an AI prompt');
        
        resBox.classList.remove('d-none');
        resBox.innerHTML = '<i class="bi bi-hourglass-split text-primary animate__animated animate__flash animate__infinite"></i> Gemini 1.5 Flash is thinking...';
        
        try {
            const res = await fetch('/api/ai/generate', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ prompt: "For a module named ${routeName}: " + prompt })
            });
            const data = await res.json();
            resBox.innerText = data.result || 'AI Error. Please try again.';
        } catch(e) {
            resBox.innerText = 'Failed to connect to AI Service.';
        }
    }

    // Auto-load on init
    loadData();
</script>

<%- include('${relPath}/footer') %>
`;

    fs.writeFileSync(file, realImplementation, 'utf8');
    replacedCount++;
  }
});

console.log("[COMPLETION BOT] Replaced " + replacedCount + " placeholders with Production AI & CRUD Templates.");
