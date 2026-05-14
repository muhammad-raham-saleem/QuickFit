'use strict';

// ── Shared state ─────────────────────────────────────────────────
const state = {
  activeTab:    'vault',
  editorResume: null,
  matchResults: null,
};

// ── Utilities ─────────────────────────────────────────────────────
function escH(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function closeModal(id) { document.getElementById(id).style.display = 'none'; }

function copyExample(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const text = el.childNodes[el.childNodes.length - 1].textContent.trim();
  navigator.clipboard.writeText(text).then(() => toast('Copied!')).catch(() => {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); document.body.removeChild(ta); toast('Copied!');
  });
}

let _toastTimer;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// ── Tabs ──────────────────────────────────────────────────────────
function switchTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  document.getElementById('panel-' + tab).classList.add('active');
  if (tab === 'vault')  renderVault();
  if (tab === 'editor') refreshEditorSelect();
}

// ── API status badge ──────────────────────────────────────────────
function updateApiStatusBadge() {
  const badge = document.getElementById('api-status-badge');
  if (getApiKey()) {
    badge.textContent = 'API Key Set';
    badge.className   = 'api-status ok';
  } else {
    badge.textContent = 'No API Key';
    badge.className   = 'api-status bad';
  }
}

// ── Vault ─────────────────────────────────────────────────────────
function renderVault() {
  const vault = loadVault();
  const keys  = Object.keys(vault);
  const list  = document.getElementById('resume-list');

  if (!keys.length) {
    list.innerHTML = `<div class="empty">
      <div class="empty-icon">📋</div>
      <div class="empty-text">No resumes yet — upload a .tex file or create one</div>
      <button class="btn btn-primary" id="empty-new-btn">+ Create Resume</button>
    </div>`;
    document.getElementById('empty-new-btn').addEventListener('click', openNewModal);
    return;
  }

  list.innerHTML = keys.map(name => {
    const r     = vault[name];
    const lines = r.content.split('\n').filter(l => l.trim()).length;
    const date  = r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '';
    return `<div class="resume-card" data-name="${escH(name)}">
      <div class="rc-info">
        <div class="rc-name">${escH(name)}</div>
        <div class="rc-meta">${lines} lines &bull; ${date}</div>
      </div>
      <div class="rc-actions">
        <button class="icon-btn" data-action="edit" title="Edit in Editor">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button class="icon-btn" data-action="rename" title="Rename">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
        </button>
        <button class="icon-btn" data-action="delete" title="Delete" style="color:var(--red)">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
        </button>
      </div>
    </div>`;
  }).join('');
}

document.getElementById('resume-list').addEventListener('click', e => {
  const btn  = e.target.closest('[data-action]');
  const card = e.target.closest('[data-name]');
  if (!btn || !card) return;
  const name = card.dataset.name;
  if (btn.dataset.action === 'edit')   { state.editorResume = name; switchTab('editor'); }
  if (btn.dataset.action === 'rename') openRenameModal(name);
  if (btn.dataset.action === 'delete') doDelete(name);
});

// ── Settings modal ────────────────────────────────────────────────
function openSettingsModal() {
  document.getElementById('settings-key-input').value = getApiKey();
  document.getElementById('modal-settings').style.display = 'flex';
  setTimeout(() => document.getElementById('settings-key-input').focus(), 80);
}

document.getElementById('settings-btn').addEventListener('click', openSettingsModal);
document.getElementById('settings-cancel').addEventListener('click', () => closeModal('modal-settings'));
document.getElementById('modal-settings').addEventListener('click', e => { if (e.target === e.currentTarget) closeModal('modal-settings'); });
document.getElementById('settings-save').addEventListener('click', () => {
  const key = document.getElementById('settings-key-input').value.trim();
  if (!key) { toast('Enter your OpenAI API key'); return; }
  setApiKey(key);
  closeModal('modal-settings');
  toast('API key saved');
});

// ── New resume modal ──────────────────────────────────────────────
function openNewModal() {
  document.getElementById('new-name').value    = '';
  document.getElementById('new-content').value = '';
  document.getElementById('modal-new').style.display = 'flex';
  setTimeout(() => document.getElementById('new-name').focus(), 80);
}

document.getElementById('vault-new-btn').addEventListener('click', openNewModal);
document.getElementById('new-cancel').addEventListener('click', () => closeModal('modal-new'));
document.getElementById('modal-new').addEventListener('click', e => { if (e.target === e.currentTarget) closeModal('modal-new'); });
document.getElementById('new-save').addEventListener('click', () => {
  const name    = document.getElementById('new-name').value.trim();
  const content = document.getElementById('new-content').value.trim();
  if (!name)    { toast('Enter a resume name'); return; }
  if (!content) { toast('Add some content'); return; }
  const vault = loadVault();
  if (vault[name] && !confirm(`Replace existing resume "${name}"?`)) return;
  vault[name] = { name, content, type: 'text', createdAt: new Date().toISOString() };
  saveVault(vault);
  closeModal('modal-new');
  renderVault();
  toast(`"${name}" saved`);
});

// ── Upload modal ──────────────────────────────────────────────────
let _uploadContent = null;

function openUploadModal() {
  _uploadContent = null;
  document.getElementById('upload-name').value  = '';
  document.getElementById('file-input').value   = '';
  document.getElementById('upload-drop').innerHTML = `
    <div class="upload-zone-icon">📄</div>
    <div class="upload-zone-text">Click or drag &amp; drop</div>
    <div class="upload-zone-sub">.tex or .txt files</div>`;
  document.getElementById('modal-upload').style.display = 'flex';
}

function readUploadedFile(file) {
  const fr = new FileReader();
  fr.onload = ev => {
    _uploadContent = ev.target.result;
    document.getElementById('upload-name').value = file.name.replace(/\.(tex|txt)$/i, '');
    document.getElementById('upload-drop').innerHTML = `
      <div class="upload-zone-icon">✅</div>
      <div class="upload-zone-text">${escH(file.name)}</div>
      <div class="upload-zone-sub">${(file.size / 1024).toFixed(1)} KB</div>`;
  };
  fr.readAsText(file);
}

document.getElementById('vault-upload-btn').addEventListener('click', openUploadModal);
document.getElementById('upload-cancel').addEventListener('click', () => closeModal('modal-upload'));
document.getElementById('modal-upload').addEventListener('click', e => { if (e.target === e.currentTarget) closeModal('modal-upload'); });
document.getElementById('upload-drop').addEventListener('click', () => document.getElementById('file-input').click());
document.getElementById('upload-drop').addEventListener('dragover', e => { e.preventDefault(); document.getElementById('upload-drop').classList.add('drag-over'); });
document.getElementById('upload-drop').addEventListener('dragleave', () => document.getElementById('upload-drop').classList.remove('drag-over'));
document.getElementById('upload-drop').addEventListener('drop', e => {
  e.preventDefault();
  document.getElementById('upload-drop').classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file) readUploadedFile(file);
});
document.getElementById('file-input').addEventListener('change', e => { if (e.target.files[0]) readUploadedFile(e.target.files[0]); });
document.getElementById('upload-save').addEventListener('click', () => {
  const name = document.getElementById('upload-name').value.trim();
  if (!name)           { toast('Enter a resume name'); return; }
  if (!_uploadContent) { toast('Upload a file first'); return; }
  const vault   = loadVault();
  if (vault[name] && !confirm(`Replace existing resume "${name}"?`)) return;
  const isLatex = /\\documentclass|\\begin\{/.test(_uploadContent);
  vault[name] = { name, content: _uploadContent, type: isLatex ? 'tex' : 'text', createdAt: new Date().toISOString() };
  saveVault(vault);
  closeModal('modal-upload');
  renderVault();
  toast(`"${name}" uploaded`);
});

// ── Rename modal ──────────────────────────────────────────────────
let _renamingName = '';

function openRenameModal(name) {
  _renamingName = name;
  document.getElementById('rename-input').value = name;
  document.getElementById('modal-rename').style.display = 'flex';
  setTimeout(() => document.getElementById('rename-input').focus(), 80);
}

document.getElementById('rename-cancel').addEventListener('click', () => closeModal('modal-rename'));
document.getElementById('modal-rename').addEventListener('click', e => { if (e.target === e.currentTarget) closeModal('modal-rename'); });
document.getElementById('rename-save').addEventListener('click', () => {
  const newName = document.getElementById('rename-input').value.trim();
  if (!newName || newName === _renamingName) { closeModal('modal-rename'); return; }
  const vault = loadVault();
  if (vault[newName] && !confirm(`Replace existing resume "${newName}"?`)) return;
  const entry = { ...vault[_renamingName], name: newName };
  delete vault[_renamingName];
  vault[newName] = entry;
  saveVault(vault);
  if (state.editorResume === _renamingName) state.editorResume = newName;
  if (state.matchResults) {
    const mr = state.matchResults.find(r => r.name === _renamingName);
    if (mr) mr.name = newName;
  }
  closeModal('modal-rename');
  renderVault();
  toast(`Renamed to "${newName}"`);
});

// ── Delete ────────────────────────────────────────────────────────
function doDelete(name) {
  if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
  const vault = loadVault();
  delete vault[name];
  saveVault(vault);
  if (state.editorResume === name) state.editorResume = null;
  if (state.matchResults) state.matchResults = state.matchResults.filter(r => r.name !== name);
  renderVault();
  toast(`"${name}" deleted`);
}

// ── Boot ──────────────────────────────────────────────────────────
seedIfNeeded();
updateApiStatusBadge();
renderVault();
if (!getApiKey()) setTimeout(openSettingsModal, 400);
