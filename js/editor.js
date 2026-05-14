'use strict';

let monacoReady  = false;
let monacoEditor = null;
let _pendingInit = null;

require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.0/min/vs' } });
require(['vs/editor/editor.main'], () => {
  monacoReady = true;
  if (_pendingInit) { _pendingInit(); _pendingInit = null; }
});

function refreshEditorSelect() {
  const vault  = loadVault();
  const sel    = document.getElementById('editor-select');
  const target = state.editorResume || sel.value || '';

  sel.innerHTML = '<option value="">— Select a resume —</option>' +
    Object.keys(vault).map(n =>
      `<option value="${escH(n)}" ${n === target ? 'selected' : ''}>${escH(n)}</option>`
    ).join('');

  if (target && vault[target]) { sel.value = target; state.editorResume = target; }
  renderEditorArea();
}

document.getElementById('editor-select').addEventListener('change', function () {
  state.editorResume = this.value || null;
  renderEditorArea();
});

function renderEditorArea() {
  const area = document.getElementById('editor-area');
  if (!state.editorResume) {
    if (monacoEditor) { monacoEditor.dispose(); monacoEditor = null; }
    area.innerHTML = '<div class="editor-placeholder">Select a resume above to start editing</div>';
    return;
  }
  const vault  = loadVault();
  const resume = vault[state.editorResume];
  if (!resume) { area.innerHTML = '<div class="editor-placeholder">Resume not found</div>'; return; }

  const diffData = state.matchResults ? state.matchResults.find(r => r.name === state.editorResume) : null;

  area.innerHTML = `
    <div class="editor-toolbar">
      <button class="btn btn-primary btn-sm" id="ed-save">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
        Save
      </button>
      <button class="btn btn-ghost btn-sm" id="ed-fork">Save as Variant</button>
      <button class="btn btn-ghost btn-sm" id="ed-dl">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        Download .tex
      </button>
      <button class="btn btn-ghost btn-sm" id="ed-pdf">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
        Download PDF
      </button>
    </div>
    <div class="editor-wrap" id="monaco-wrap"></div>
    ${diffData
      ? buildDiffPanel(diffData)
      : '<div class="diff-hint" style="margin-top:8px">Run a Match scan to see keyword diff here.</div>'}
  `;

  document.getElementById('ed-save').addEventListener('click', saveEditorContent);
  document.getElementById('ed-fork').addEventListener('click', forkResume);
  document.getElementById('ed-dl').addEventListener('click', downloadResume);
  document.getElementById('ed-pdf').addEventListener('click', downloadAsPdf);

  mountMonaco(resume.content);
}

function mountMonaco(content) {
  const doMount = () => {
    const wrap = document.getElementById('monaco-wrap');
    if (!wrap) return;
    if (monacoEditor) { monacoEditor.dispose(); monacoEditor = null; }
    monacoEditor = monaco.editor.create(wrap, {
      value: content,
      language: 'plaintext',
      theme: 'vs-dark',
      fontSize: 13,
      lineNumbers: 'on',
      wordWrap: 'on',
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      automaticLayout: true,
      padding: { top: 10, bottom: 10 },
    });
  };
  monacoReady ? doMount() : (_pendingInit = doMount);
}

function saveEditorContent() {
  if (!monacoEditor) { toast('Editor not ready'); return; }
  const vault = loadVault();
  if (!state.editorResume || !vault[state.editorResume]) { toast('No resume selected'); return; }
  vault[state.editorResume].content = monacoEditor.getValue();
  saveVault(vault);
  toast('Saved!');
}

function forkResume() {
  if (!monacoEditor) { toast('Editor not ready'); return; }
  const base    = state.editorResume || 'Resume';
  const name    = prompt(`Name for new variant (base: "${base}"):`);
  if (!name || !name.trim()) return;
  const newName = name.trim();
  const vault   = loadVault();
  if (vault[newName] && !confirm(`Replace existing resume "${newName}"?`)) return;
  vault[newName] = {
    name: newName,
    content: monacoEditor.getValue(),
    type: vault[state.editorResume]?.type || 'text',
    createdAt: new Date().toISOString(),
  };
  saveVault(vault);
  state.editorResume = newName;
  refreshEditorSelect();
  toast(`"${newName}" saved`);
}

function downloadResume() {
  if (!monacoEditor) { toast('Editor not ready'); return; }
  const slug = (state.editorResume || 'resume').replace(/[^a-z0-9_\-]/gi, '_');
  const blob = new Blob([monacoEditor.getValue()], { type: 'text/plain' });
  const url  = URL.createObjectURL(blob);
  const a    = Object.assign(document.createElement('a'), { href: url, download: slug + '.tex' });
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  toast('Downloading…');
}

function latexToHtml(src) {
  let s = src;
  s = s.replace(/\\documentclass[\s\S]*?\\begin\{document\}/i, '');
  s = s.replace(/\\end\{document\}/gi, '');
  s = s.replace(/%.*$/gm, '');
  s = s.replace(/\\section\*?\{([^}]+)\}/g, '<h2>$1</h2>');
  s = s.replace(/\\subsection\*?\{([^}]+)\}/g, '<h3>$1</h3>');
  s = s.replace(/\\subsubsection\*?\{([^}]+)\}/g, '<h4>$1</h4>');
  s = s.replace(/\\textbf\{([^}]+)\}/g, '<strong>$1</strong>');
  s = s.replace(/\\textit\{([^}]+)\}/g, '<em>$1</em>');
  s = s.replace(/\\underline\{([^}]+)\}/g, '<u>$1</u>');
  s = s.replace(/\\emph\{([^}]+)\}/g, '<em>$1</em>');
  s = s.replace(/\\href\{[^}]+\}\{([^}]+)\}/g, '$1');
  s = s.replace(/\\url\{([^}]+)\}/g, '$1');
  s = s.replace(/\\begin\{itemize\}/gi, '<ul>');
  s = s.replace(/\\end\{itemize\}/gi, '</ul>');
  s = s.replace(/\\begin\{enumerate\}/gi, '<ol>');
  s = s.replace(/\\end\{enumerate\}/gi, '</ol>');
  s = s.replace(/\\item\s*/g, '<li>');
  s = s.replace(/\\\\(\[.*?\])?/g, '<br>');
  s = s.replace(/\\newline/g, '<br>');
  s = s.replace(/\\vspace\{[^}]*\}/g, '<div style="margin:6px 0"></div>');
  s = s.replace(/\\hspace\{[^}]*\}/g, ' ');
  s = s.replace(/\\noindent\b/g, '');
  s = s.replace(/\\centering\b/g, '');
  s = s.replace(/\\begin\{[^}]+\}/g, '');
  s = s.replace(/\\end\{[^}]+\}/g, '');
  s = s.replace(/\\[a-zA-Z]+\{([^}]*)\}/g, '$1');
  s = s.replace(/\\[a-zA-Z]+\b/g, '');
  s = s.replace(/---/g, '—').replace(/--/g, '–');
  s = s.replace(/``/g, '“').replace(/''/g, '”');
  s = s.replace(/`/g, '‘').replace(/'/g, '’');
  s = s.replace(/~/g, ' ');
  s = s.replace(/&/g, ' ');
  s = s.replace(/\n{3,}/g, '\n\n');
  s = s.split(/\n\n+/).map(p => `<p>${p.replace(/\n/g, ' ').trim()}</p>`).join('\n');
  return s;
}

function downloadAsPdf() {
  if (!monacoEditor) { toast('Editor not ready'); return; }
  const name = state.editorResume || 'Resume';
  const body = latexToHtml(monacoEditor.getValue());
  const win  = window.open('', '_blank');
  if (!win) { toast('Allow popups to download PDF'); return; }
  win.document.write(`<!DOCTYPE html><html><head>
<meta charset="utf-8">
<title>${name}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Georgia', serif; font-size: 11pt; color: #111; max-width: 750px; margin: 0 auto; padding: 28px 32px; line-height: 1.55; }
  h2 { font-size: 13pt; text-transform: uppercase; letter-spacing: 0.08em; border-bottom: 1px solid #111; margin: 18px 0 6px; padding-bottom: 3px; }
  h3 { font-size: 11.5pt; margin: 12px 0 4px; }
  h4 { font-size: 11pt; margin: 10px 0 3px; font-style: italic; }
  p  { margin: 4px 0; }
  ul, ol { margin: 4px 0 4px 20px; }
  li { margin: 2px 0; }
  strong { font-weight: 700; }
  @media print {
    body { padding: 0; max-width: 100%; }
    @page { margin: 18mm 16mm; }
  }
</style>
</head><body>
${body}
<script>window.onload=()=>{window.print();}<\/script>
</body></html>`);
  win.document.close();
}
