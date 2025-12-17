/* -------------------------
   USER MANAGEMENT
-------------------------- */
const userList = [];
const userListEl = document.getElementById("userList");
const assignedUserSelect = document.getElementById("assignedUser");

// If the 'Add User' button exists, wire a single safe handler that checks targets
const addUserBtnEl = document.getElementById('addUserBtn');
if (addUserBtnEl) {
  addUserBtnEl.addEventListener('click', () => {
    const nameInput = document.getElementById('newUser');
    const name = nameInput ? nameInput.value.trim() : '';
    if (!name) return;

    userList.push(name);

    const li = document.createElement('li');
    li.textContent = name;
    if (userListEl) userListEl.appendChild(li);

    if (assignedUserSelect) {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      assignedUserSelect.appendChild(option);
    }

    if (nameInput) nameInput.value = '';
  });
}

// keep datalist in sync with added users
function refreshAssignedDatalist(){
  const dl = document.getElementById('assignedDatalist');
  if(!dl) return;
  dl.innerHTML = '';
  userList.forEach(u=>{
    const opt = document.createElement('option');
    opt.value = u;
    dl.appendChild(opt);
  });
}

// update existing add user flow to refresh datalist and alternate assigned select
const addUserBtn = document.getElementById('addUserBtn');
if(addUserBtn){
  addUserBtn.addEventListener('click', ()=>{
    const name = document.getElementById('newUser').value.trim();
    if(!name) return;
    userList.push(name);
    const li = document.createElement('li'); li.textContent = name; document.getElementById('userList').appendChild(li);
    refreshAssignedDatalist();
    document.getElementById('newUser').value = '';
  });
}

// on load, populate datalist if any users exist from previous code
refreshAssignedDatalist();

/* -------------------------
   PROJECT MANAGEMENT
-------------------------- */document.getElementById("addProjectBtn").addEventListener("click", () => {
  const name = document.getElementById("inProject").value.trim();
  const assigned = document.getElementById("inAssigned").value;
  const start = document.getElementById("inStart").value;
  const end = document.getElementById("inEnd").value;
  const status = document.getElementById("inStatus").value;
  let percent = parseFloat(document.getElementById("inPercent").value);

  if (!name || !assigned) return;
  if (isNaN(percent)) percent = 0;

  const tbody = document.getElementById("projectTableBody");
  const row = document.createElement("tr");

  row.innerHTML = `
    <td>${name}</td>
    <td>${assigned}</td>
    <td>${start || "-"}</td>
    <td>${end || "-"}</td>
    <td>${status}</td>
    <td>${percent}%</td>
  `;

  tbody.appendChild(row);

  // ✅ Clear input row
  document.getElementById("inProject").value = "";
  document.getElementById("inStart").value = "";
  document.getElementById("inEnd").value = "";
  document.getElementById("inPercent").value = 0;
});
/* -------------------------
   IMAGE PREVIEW
-------------------------- */
const imageInput = document.getElementById("imageInput");
const previewImage = document.getElementById("previewImage");
const previewPlaceholder = document.getElementById("previewPlaceholder");

imageInput.addEventListener("change", () => {
  const file = imageInput.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = e => {
    previewImage.src = e.target.result;
    previewImage.style.display = "block";
    previewPlaceholder.style.display = "none";
  };
  reader.readAsDataURL(file);
});

/* -------------------------
   COLLAPSE PREVIEW
-------------------------- */
const previewPanel = document.getElementById("previewPanel");
const togglePreview = document.getElementById("togglePreview");

togglePreview.addEventListener("click", () => {
  previewPanel.classList.toggle("collapsed");
  togglePreview.textContent = previewPanel.classList.contains("collapsed")
    ? "Show"
    : "Hide";
});

/* -------------------------
   DRAG RESIZE PREVIEW
-------------------------- */
const dragHandle = document.getElementById("dragHandle");
let isDragging = false;
let startX = 0;
let startWidth = 0;

dragHandle.addEventListener("mousedown", e => {
  isDragging = true;
  startX = e.clientX;
  startWidth = previewPanel.getBoundingClientRect().width;
  document.body.style.cursor = "col-resize";
});

window.addEventListener("mousemove", e => {
  if (!isDragging) return;
  const dx = e.clientX - startX;
  let newWidth = startWidth + dx;

  if (newWidth < 200) newWidth = 200;
  if (newWidth > 600) newWidth = 600;

  previewPanel.style.width = newWidth + "px";
});

window.addEventListener("mouseup", () => {
  isDragging = false;
  document.body.style.cursor = "default";
});
let sessions = JSON.parse(localStorage.getItem("projectSessions") || "{}");

function refreshSessionList() {
  const list = document.getElementById("sessionList");
  list.innerHTML = "";
  Object.keys(sessions).forEach(name => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    list.appendChild(opt);
  });
}

refreshSessionList();

document.getElementById("saveSessionBtn").addEventListener("click", () => {
  const name = document.getElementById("sessionName").value.trim();
  if (!name) return;

  const rows = [...document.querySelectorAll("#projectTableBody tr")].map(tr => {
    return [...tr.children].map(td => td.textContent);
  });

  sessions[name] = rows;
  localStorage.setItem("projectSessions", JSON.stringify(sessions));
  refreshSessionList();
});

document.getElementById("loadSessionBtn").addEventListener("click", () => {
  const name = document.getElementById("sessionList").value;
  if (!name) return;

  const tbody = document.getElementById("projectTableBody");
  tbody.innerHTML = "";

  sessions[name].forEach(row => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${row[0]}</td>
      <td>${row[1]}</td>
      <td>${row[2]}</td>
      <td>${row[3]}</td>
      <td>${row[4]}</td>
      <td>${row[5]}</td>
    `;
    tbody.appendChild(tr);
  });
});
// Cloud/session storage helper: use Firestore if initialized, otherwise fallback to localStorage-backed memory
const hasFirestore = (typeof db !== 'undefined' && db && typeof db.collection === 'function');
const _memorySessions = JSON.parse(localStorage.getItem('cloudSessions') || '{}');

async function saveSessionToCloud(sessionName, rows) {
  if (hasFirestore) {
    return db.collection('sessions').doc(sessionName).set({ rows: rows, timestamp: Date.now() });
  }
  // fallback: store in localStorage under cloudSessions
  _memorySessions[sessionName] = { rows: rows, timestamp: Date.now() };
  localStorage.setItem('cloudSessions', JSON.stringify(_memorySessions));
  return Promise.resolve();
}

async function loadSessionFromCloud(sessionName) {
  if (hasFirestore) {
    const doc = await db.collection('sessions').doc(sessionName).get();
    if (doc.exists) return doc.data().rows;
    return null;
  }
  const entry = _memorySessions[sessionName];
  return entry ? entry.rows : null;
}
document.getElementById("saveSessionBtn").addEventListener("click", async () => {
  const name = document.getElementById("sessionName").value.trim();
  if (!name) return;

  const rows = [...document.querySelectorAll("#projectTableBody tr")].map(tr => {
    return [...tr.children].map(td => td.textContent);
  });

  await saveSessionToCloud(name, rows);
  alert("Session saved to cloud");
});
document.getElementById("loadSessionBtn").addEventListener("click", async () => {
  const name = document.getElementById("sessionList").value;
  if (!name) return;

  const rows = await loadSessionFromCloud(name);
  if (!rows) return alert("No session found");

  const tbody = document.getElementById("projectTableBody");
  tbody.innerHTML = "";

  rows.forEach(row => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${row[0]}</td>
      <td>${row[1]}</td>
      <td>${row[2]}</td>
      <td>${row[3]}</td>
      <td>${row[4]}</td>
      <td>${row[5]}</td>
    `;
    tbody.appendChild(tr);
  });
});
async function loadSessionList() {
  const list = document.getElementById('sessionList');
  list.innerHTML = '';
  if (hasFirestore) {
    const snapshot = await db.collection('sessions').get();
    snapshot.forEach(doc => {
      const opt = document.createElement('option');
      opt.value = doc.id;
      opt.textContent = doc.id;
      list.appendChild(opt);
    });
    return;
  }
  // fallback: read from localStorage-backed memorySessions
  Object.keys(_memorySessions).forEach(name => {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    list.appendChild(opt);
  });
}

loadSessionList();
// Left panel collapse toggle
const toggleLeft = document.getElementById('toggleLeft');
const leftPanel = document.querySelector('.left-panel');
if(toggleLeft && leftPanel){
  // restore state
  const leftCollapsed = localStorage.getItem('leftCollapsed') === '1';
  if(leftCollapsed) leftPanel.classList.add('collapsed');
  toggleLeft.textContent = leftCollapsed ? '▶' : '◀';

  toggleLeft.addEventListener('click', ()=>{
    leftPanel.classList.toggle('collapsed');
    const isCollapsed = leftPanel.classList.contains('collapsed');
    localStorage.setItem('leftCollapsed', isCollapsed ? '1' : '0');
    // rotate arrow
    toggleLeft.textContent = isCollapsed ? '▶' : '◀';
  });
}

// RIGHT PANEL: collapse/expand arrow button
const togglePreviewRight = document.getElementById('togglePreviewRight');
const rightPanel = document.querySelector('.right-panel');
if (togglePreviewRight && rightPanel) {
  // restore state
  const rightCollapsed = localStorage.getItem('rightCollapsed') === '1';
  if (rightCollapsed) rightPanel.classList.add('collapsed');
  // show ▶ when expanded (click to collapse to right), ◀ when collapsed (click to expand)
  togglePreviewRight.textContent = rightCollapsed ? '◀' : '▶';
  togglePreviewRight.setAttribute('aria-expanded', (!rightCollapsed).toString());

  togglePreviewRight.addEventListener('click', () => {
    rightPanel.classList.toggle('collapsed');
    const isCollapsed = rightPanel.classList.contains('collapsed');
    localStorage.setItem('rightCollapsed', isCollapsed ? '1' : '0');
    togglePreviewRight.textContent = isCollapsed ? '◀' : '▶';
    togglePreviewRight.setAttribute('aria-expanded', (!isCollapsed).toString());
  });
}

// Enhance project tracker: add delete button per row and export/clear features
const projectTableBody = document.getElementById('projectTableBody');

// When creating project rows, read assigned from input value (allow free text)
function createProjectRow({name, assigned, start, end, status, percent}){
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td>${name}</td>
    <td>${assigned}</td>
    <td>${start || ''}</td>
    <td>${end || ''}</td>
    <td>${status}</td>
    <td>${percent}%</td>
    <td><button class="delete-row-btn" aria-label="Delete project">Delete</button></td>
  `;

  tr.querySelector('.delete-row-btn').addEventListener('click', ()=> tr.remove());
  return tr;
}

// intercept addProjectBtn to use new row creator
const addProjectBtn = document.getElementById('addProjectBtn');
if(addProjectBtn){
  addProjectBtn.addEventListener('click', ()=>{
    const name = document.getElementById('inProject').value.trim();
    const assigned = document.getElementById('inAssigned').value.trim();
    const start = document.getElementById('inStart').value;
    const end = document.getElementById('inEnd').value;
    const status = document.getElementById('inStatus').value;
    let percent = parseFloat(document.getElementById('inPercent').value);
    if(!name || !assigned) return;
    if(isNaN(percent)) percent = 0;

    const row = createProjectRow({name, assigned, start, end, status, percent});
    projectTableBody.appendChild(row);

    // clear inputs
    document.getElementById('inProject').value = '';
    document.getElementById('inStart').value = '';
    document.getElementById('inEnd').value = '';
    document.getElementById('inPercent').value = 0;
  });
}

// export functions
function getTableData(){
  return [...projectTableBody.querySelectorAll('tr')].map(tr=>{
    const cells = tr.querySelectorAll('td');
    return {
      project: cells[0].textContent,
      assigned: cells[1].textContent,
      start: cells[2].textContent,
      end: cells[3].textContent,
      status: cells[4].textContent,
      percent: parseFloat(cells[5].textContent.replace('%','')) || 0
    };
  });
}

function download(filename, text){
  const a = document.createElement('a');
  a.href = 'data:application/octet-stream;charset=utf-8,' + encodeURIComponent(text);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

const exportJsonBtn = document.getElementById('exportJsonBtn');
if(exportJsonBtn){
  exportJsonBtn.addEventListener('click', ()=>{
    const data = getTableData();
    download('projects.json', JSON.stringify(data, null, 2));
  });
}

const exportCsvBtn = document.getElementById('exportCsvBtn');
if(exportCsvBtn){
  exportCsvBtn.addEventListener('click', ()=>{
    const data = getTableData();
    const header = ['project','assigned','start','end','status','percent'];
    const rows = data.map(d=> header.map(h=> '"'+ (d[h] ?? '') + '"').join(','));
    download('projects.csv', header.join(',') + '\n' + rows.join('\n'));
  });
}

const clearProjectsBtn = document.getElementById('clearProjectsBtn');
if(clearProjectsBtn){
  clearProjectsBtn.addEventListener('click', ()=>{
    if(confirm('Clear all projects?')) projectTableBody.innerHTML = '';
  });
}

const showGanttBtn = document.getElementById('showGanttBtn');
function renderGanttInto(containerId){
  const data = getTableData();
  const ph = document.getElementById(containerId);
  ph.innerHTML = '';
  if(!data.length){ ph.textContent = 'No project data to build Gantt.'; return; }

  // normalize dates for Gantt: accept ISO YYYY-MM-DD or common slashed formats and fallback to today
  function parseToIso(s){
    if(!s) return null;
    s = String(s).trim();
    if(!s) return null;
    // already ISO
    if(/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    // handle slashes or dots or dashes like 1/2/1992 or 01.02.1992 or 1-2-1992
    const parts = s.split(/[\/\.\-]/).map(p=>p.trim()).filter(Boolean);
    if(parts.length !== 3) return null;
    let a = parseInt(parts[0],10);
    let b = parseInt(parts[1],10);
    let c = parseInt(parts[2],10);
    if(Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(c)) return null;
    // normalize year
    if(c < 100) c = (c < 50) ? 2000 + c : 1900 + c;

    // decide ordering: if first part > 31 invalid; if first > 12 then likely day (D/M/Y)
    let year = c, month = null, day = null;
    if(a > 31 || b > 31) return null;
    if(a > 12){ day = a; month = b; }
    else if(b > 12){ day = b; month = a; }
    else {
      // ambiguous, assume MM/DD/YYYY (US) which is common for input like 1/1/1992
      month = a; day = b;
    }
    if(month < 1 || month > 12 || day < 1 || day > 31) return null;
    return String(year).padStart(4,'0') + '-' + String(month).padStart(2,'0') + '-' + String(day).padStart(2,'0');
  }
  const today = new Date().toISOString().slice(0,10);
  const tasks = data.map((d, idx)=>{
    const rawStart = (d.start || '').toString().trim();
    const rawEnd = (d.end || '').toString().trim();
    const startIso = parseToIso(rawStart);
    const endIso = parseToIso(rawEnd);
    const start = startIso || endIso || today;
    const end = endIso || startIso || start;
    return {
      id: 'T' + (idx+1),
      name: d.project || ('Task ' + (idx+1)),
      start: start,
      end: end,
      progress: Math.round(d.percent) || 0,
      custom_class: ''
    };
  });

  ensureGanttLoaded().then(()=>{
    try{
      const gantt = new Gantt('#' + containerId, tasks, {
        view_mode: 'Day',
        date_format: 'YYYY-MM-DD',
        on_click: (task) => { console.log('task click', task); },
        on_date_change: (task, start, end) => { console.log('date change', task, start, end); },
      });
    }catch(err){
      ph.textContent = 'Failed to render Gantt: ' + err.message;
      console.error(err);
    }
  }).catch(err=>{
    ph.textContent = 'Failed to load Gantt library: ' + err.message;
    console.error(err);
  });
}

if(showGanttBtn){
  // set initial label
  showGanttBtn.textContent = (document.getElementById('ganttPanel') && document.getElementById('ganttPanel').classList.contains('collapsed')) ? 'Show Gantt' : 'Hide Gantt';

  showGanttBtn.addEventListener('click', async ()=>{
    const gp = document.getElementById('ganttPanel');
    if(!gp) return;
    const isCollapsed = gp.classList.contains('collapsed');

    if(isCollapsed){
      gp.classList.remove('collapsed');
      // ensure library loaded then render
      try{ await ensureGanttLoaded(); }catch(e){ console.error('Failed to load Gantt lib', e); }
      renderGanttInto('ganttWrapper');
      showGanttBtn.textContent = 'Hide Gantt';
    } else {
      gp.classList.add('collapsed');
      showGanttBtn.textContent = 'Show Gantt';
    }

    // update layout after transition
    setTimeout(()=>{ window.dispatchEvent(new Event('resize')); }, 160);
  });
}

/* --- Auto-update Gantt when tracker data changes ---
(function(){
  const ganttPanel = document.getElementById('ganttPanel');
  const projectBody = document.getElementById('projectTableBody');
  if(!projectBody) return;

  function debounce(fn, wait){ let t = null; return (...args)=>{ clearTimeout(t); t = setTimeout(()=> fn.apply(this, args), wait); }; }

  function isGanttVisible(){ return ganttPanel && !ganttPanel.classList.contains('collapsed'); }

  const tryUpdate = debounce(()=>{
    if(!isGanttVisible()) return;
    // only render when there's data to show
    const data = getTableData();
    if(!data || !data.length){
      // clear gantt area message
      const ph = document.getElementById('ganttWrapper'); if(ph) ph.textContent = 'No project data to build Gantt.'; return;
    }
    renderGanttInto('ganttWrapper');
  }, 250);

  // observe structural changes (rows added/removed/edited)
  const mo = new MutationObserver(tryUpdate);
  mo.observe(projectBody, { childList: true, subtree: true, characterData: true });

  // Also hook into known actions that modify rows (add, clear, load)
  const addBtn = document.getElementById('addProjectBtn');
  if(addBtn) addBtn.addEventListener('click', ()=> setTimeout(tryUpdate, 40));
  const clearBtn = document.getElementById('clearProjectsBtn');
  if(clearBtn) clearBtn.addEventListener('click', ()=> setTimeout(tryUpdate, 60));
  const loadBtn = document.getElementById('loadSessionBtn');
  if(loadBtn) loadBtn.addEventListener('click', ()=> setTimeout(tryUpdate, 120));

  // initial render if panel visible and data exists
  setTimeout(()=>{ tryUpdate(); }, 120);

  // expose control for manual forcing
  window.refreshGanttFromTracker = tryUpdate;

})();

// helper to ensure the Frappe Gantt library is available (load dynamically if needed)
function ensureGanttLoaded(){
  return new Promise((resolve, reject)=>{
    if(window.Gantt) return resolve();
    const src = 'https://unpkg.com/frappe-gantt/dist/frappe-gantt.min.js';
    // if script already added but not yet registered, wait for it
    const existing = Array.from(document.getElementsByTagName('script')).find(s=>s.src && s.src.indexOf('frappe-gantt')>-1);
    if(existing){
      if(window.Gantt) return resolve();
      existing.addEventListener('load', ()=> window.Gantt ? resolve() : reject(new Error('Gantt failed to register')));
      existing.addEventListener('error', ()=> reject(new Error('Failed to load gantt script')));
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = ()=> {
      if(window.Gantt) resolve();
      else reject(new Error('Gantt loaded but did not register global Gantt'));
    };
    s.onerror = ()=> reject(new Error('Failed to load gantt script'));
    document.head.appendChild(s);
  });
}

// expose getTableData to window for external charting libs
window.getTrackerData = getTableData;
/* -------------------------
   FILE UPLOAD
-------------------------- */
const uploadFileBtn = document.getElementById('uploadFileBtn');
const uploadStatus = document.getElementById('uploadStatus');

if(uploadFileBtn){
  uploadFileBtn.addEventListener('click', async ()=>{
    uploadStatus.textContent = '';
    const file = document.getElementById('imageInput').files[0];
    if(!file) return uploadStatus.textContent = 'No file selected';

    const form = new FormData();
    form.append('file', file, file.name);

    const progressEl = document.getElementById('uploadProgress');
    const progressBar = document.getElementById('uploadProgressBar');
    progressEl.style.display = 'block';
    progressBar.style.width = '0%';

    // try server firebase path first (no progress available via fetch easily)
    async function doPostFetch(url){
      const resp = await fetch(url, { method: 'POST', body: form });
      if(!resp.ok) throw new Error('Upload failed: ' + resp.status);
      return resp.json();
    }

    // fallback using XHR so we can show progress
    function doPostXhr(url){
      return new Promise((resolve, reject)=>{
        const xhr = new XMLHttpRequest();
        xhr.open('POST', url);
        xhr.upload.onprogress = function(e){
          if(e.lengthComputable){
            const pct = Math.round((e.loaded / e.total) * 100);
            progressBar.style.width = pct + '%';
          }
        };
        xhr.onload = function(){
          if(xhr.status >= 200 && xhr.status < 300){
            try{ resolve(JSON.parse(xhr.responseText)); } catch(e){ resolve({ url: '', name: '' }); }
          } else reject(new Error('Upload failed: ' + xhr.status));
        };
        xhr.onerror = function(){ reject(new Error('Network error')); };
        xhr.send(form);
      });
    }

    uploadStatus.textContent = 'Uploading...';
    try{
      let result;
      try{
        // attempt firebase upload via fetch (no progress)
        result = await doPostFetch('/upload-to-firebase');
      }catch(err){
        console.warn('/upload-to-firebase failed, falling back to /upload', err.message);
        // use XHR for progress
        result = await doPostXhr('/upload');
      }

      uploadStatus.innerHTML = 'Uploaded: <a href="'+ result.url + '" target="_blank">' + (result.name || result.path || result.url) + '</a>';
      // if uploaded to server path, show as preview
      if(result.url && result.url.startsWith('/')){
        const link = result.url;
        previewImage.src = link;
        previewImage.style.display = 'block';
        previewPlaceholder.style.display = 'none';
      }
    }catch(err){
      console.error(err);
      uploadStatus.textContent = 'Upload error: ' + err.message;
    }finally{
      // finish progress
      progressBar.style.width = '100%';
      setTimeout(()=>{ progressEl.style.display = 'none'; }, 800);
    }
  });
}

/* TRACKER: make fixed bottom panel resizable via the centered top handle */
(function(){
  const trackerPanel = document.getElementById('trackerPanel');
  const trackerHandle = document.getElementById('trackerHandle');
  if(!trackerPanel || !trackerHandle) return;

  const BOTTOM_OFFSET = 12; // must match CSS bottom
  let isResizing = false;

  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }

  function updateTrackerSides(){
    const leftPanel = document.querySelector('.left-panel');
    const rightPanel = document.querySelector('.right-panel');
    const leftRect = leftPanel ? leftPanel.getBoundingClientRect() : { right: 12 };
    const rightRect = rightPanel ? rightPanel.getBoundingClientRect() : { left: window.innerWidth - 12 };

    const left = Math.max(12, Math.round(leftRect.right + 12));
    const right = Math.max(12, Math.round(window.innerWidth - rightRect.left + 12));

    trackerPanel.style.left = left + 'px';
    trackerPanel.style.right = right + 'px';

    // update CSS variable so the center-column reserves space and content isn't covered
    document.documentElement.style.setProperty('--tracker-height', (trackerPanel.offsetHeight + 48) + 'px');
  }

  // initial update
  updateTrackerSides();

  // respond to window resize
  window.addEventListener('resize', updateTrackerSides);

  // attach to panel collapse buttons if present so sides update when panels collapse
  const toggleLeftBtn = document.getElementById('toggleLeft');
  const togglePreviewRightBtn = document.getElementById('togglePreviewRight');
  if(toggleLeftBtn) toggleLeftBtn.addEventListener('click', ()=> setTimeout(updateTrackerSides, 200));
  if(togglePreviewRightBtn) togglePreviewRightBtn.addEventListener('click', ()=> setTimeout(updateTrackerSides, 200));

  // start resize
  let startY = 0;
  trackerHandle.addEventListener('mousedown', (e)=>{
    isResizing = true;
    startY = e.clientY;
    document.body.style.cursor = 'ns-resize';
    e.preventDefault();
  });

  // touch support
  trackerHandle.addEventListener('touchstart', (e)=>{
    isResizing = true;
    startY = (e.touches && e.touches[0]) ? e.touches[0].clientY : 0;
    document.body.style.cursor = 'ns-resize';
    e.preventDefault();
  }, {passive:false});

  window.addEventListener('mousemove', (e)=>{
    if(!isResizing) return;
    const y = e.clientY;
    const newHeight = clamp(window.innerHeight - y - BOTTOM_OFFSET, 120, window.innerHeight - 140);
    trackerPanel.style.height = newHeight + 'px';
    document.documentElement.style.setProperty('--tracker-height', (newHeight + 48) + 'px');
  });

  window.addEventListener('touchmove', (e)=>{
    if(!isResizing) return;
    const touch = (e.touches && e.touches[0]) || null;
    if(!touch) return;
    const y = touch.clientY;
    const newHeight = clamp(window.innerHeight - y - BOTTOM_OFFSET, 120, window.innerHeight - 140);
    trackerPanel.style.height = newHeight + 'px';
    document.documentElement.style.setProperty('--tracker-height', (newHeight + 48) + 'px');
  }, {passive:false});

  window.addEventListener('mouseup', ()=>{
    if(!isResizing) return;
    isResizing = false;
    document.body.style.cursor = '';
    updateTrackerSides();
  });
  window.addEventListener('touchend', ()=>{
    if(!isResizing) return;
    isResizing = false;
    document.body.style.cursor = '';
    updateTrackerSides();
  });

})();

/* GANTT: fixed top panel with collapse + drag-to-resize */
(function(){
  const ganttPanel = document.getElementById('ganttPanel');
  const ganttHandle = document.getElementById('ganttHandle');
  const showGanttBtn = document.getElementById('showGanttBtn');
  if(!ganttPanel || !ganttHandle) return;

  const TOP_OFFSET = 12;
  let isResizing = false;
  let startY = 0;

  function clamp(v,a,b){ return Math.max(a, Math.min(b, v)); }

  function updateGanttSides(){
    const leftPanel = document.querySelector('.left-panel');
    const rightPanel = document.querySelector('.right-panel');
    const leftRect = leftPanel ? leftPanel.getBoundingClientRect() : { right: 12 };
    const rightRect = rightPanel ? rightPanel.getBoundingClientRect() : { left: window.innerWidth - 12 };

    const left = Math.max(12, Math.round(leftRect.right + 12));
    const right = Math.max(12, Math.round(window.innerWidth - rightRect.left + 12));

    ganttPanel.style.left = left + 'px';
    ganttPanel.style.right = right + 'px';

    // update CSS var to reserve space at the top
    document.documentElement.style.setProperty('--gantt-height', (ganttPanel.offsetHeight + 48) + 'px');
  }

  updateGanttSides();
  window.addEventListener('resize', updateGanttSides);

  const toggleLeftBtn = document.getElementById('toggleLeft');
  const togglePreviewRightBtn = document.getElementById('togglePreviewRight');
  if(toggleLeftBtn) toggleLeftBtn.addEventListener('click', ()=> setTimeout(updateGanttSides, 200));
  if(togglePreviewRightBtn) togglePreviewRightBtn.addEventListener('click', ()=> setTimeout(updateGanttSides, 200));

  // clicking handle toggles collapse/expand
  ganttHandle.addEventListener('click', (e)=>{
    // ignore click if it was part of a drag (simple threshold)
    if(Math.abs((e.clientY||0) - (startY||0)) > 6) return;
    ganttPanel.classList.toggle('collapsed');
    setTimeout(updateGanttSides, 160);
  });

  // start resize gestures
  ganttHandle.addEventListener('mousedown', (e)=>{
    isResizing = true; startY = e.clientY; document.body.style.cursor = 'ns-resize'; e.preventDefault();
  });
  ganttHandle.addEventListener('touchstart', (e)=>{ isResizing = true; startY = (e.touches && e.touches[0]) ? e.touches[0].clientY : 0; document.body.style.cursor = 'ns-resize'; e.preventDefault(); }, {passive:false});

  window.addEventListener('mousemove', (e)=>{
    if(!isResizing) return;
    const y = e.clientY;
    const newHeight = clamp(y - TOP_OFFSET, 80, window.innerHeight - 160);
    ganttPanel.style.height = newHeight + 'px';
    document.documentElement.style.setProperty('--gantt-height', (newHeight + 48) + 'px');
  });
  window.addEventListener('touchmove', (e)=>{
    if(!isResizing) return; const t = (e.touches && e.touches[0]) || null; if(!t) return; const y = t.clientY; const newHeight = clamp(y - TOP_OFFSET, 80, window.innerHeight - 160); ganttPanel.style.height = newHeight + 'px'; document.documentElement.style.setProperty('--gantt-height', (newHeight + 48) + 'px'); }, {passive:false});

  window.addEventListener('mouseup', ()=>{ if(!isResizing) return; isResizing = false; document.body.style.cursor = ''; updateGanttSides(); });
  window.addEventListener('touchend', ()=>{ if(!isResizing) return; isResizing = false; document.body.style.cursor = ''; updateGanttSides(); });

  // optional button to toggle gantt via UI
  if(showGanttBtn){ showGanttBtn.addEventListener('click', ()=>{ ganttPanel.classList.toggle('collapsed'); setTimeout(updateGanttSides, 160); }); }

})();