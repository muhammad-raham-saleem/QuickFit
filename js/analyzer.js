'use strict';

function buildDiffPanel(d) {
  const cls = d.score >= 70 ? 'hi' : d.score >= 50 ? 'md' : 'lo';

  const matchedHtml = d.matched.slice(0, 40).map(k =>
    `<span class="chip g">${escH(k)}</span>`).join('');

  const closeHtml = d.close.slice(0, 20).map((c, i) => `
    <div class="close-item">
      <div class="close-item-terms">
        <span class="close-jd">${escH(c.jd_term || '')}</span>
        <span class="close-arr">→</span>
        <span class="close-res">${escH(c.resume_term || '')}</span>
      </div>
      <div class="close-sugg"><span class="close-sugg-label">💡 </span>${escH(c.suggestion || '')}</div>
      ${c.example ? `<div class="close-example" id="ex-${d.name.replace(/\s/g, '_')}-${i}">
        <div class="close-example-label">Reworded example</div>
        <button class="copy-btn" onclick="copyExample('ex-${d.name.replace(/\s/g, '_')}-${i}')">Copy</button>
        ${escH(c.example)}
      </div>` : ''}
    </div>`).join('');

  const missingHtml = d.missing.slice(0, 30).map(k =>
    `<span class="chip r">${escH(k)}</span>`).join('');

  return `<div class="diff-panel">
    <div class="diff-panel-title">
      Keyword Diff
      <span class="score-num ${cls}" style="font-size:15px">${d.score}%</span>
      <span style="font-size:12px;color:var(--text-dim);font-weight:400">GPT-4o-mini analysis</span>
    </div>
    ${d.matched.length ? `<div class="diff-bucket">
      <div class="diff-label g">✓ Matched (${d.matched.length})</div>
      <div class="chips">${matchedHtml}</div>
    </div>` : ''}
    ${d.close.length ? `<div class="diff-bucket">
      <div class="diff-label y">~ Close / Needs Rewording (${d.close.length})</div>
      ${closeHtml}
    </div>` : ''}
    ${d.missing.length ? `<div class="diff-bucket">
      <div class="diff-label r">✗ Missing (${d.missing.length})</div>
      <div class="chips">${missingHtml}</div>
    </div>` : ''}
  </div>`;
}

async function runMatch() {
  const jdText = document.getElementById('jd-input').value.trim();
  if (!jdText) { toast('Paste a job description first'); return; }

  const vault = loadVault();
  const keys  = Object.keys(vault);
  if (!keys.length) { toast('Add resumes to your vault first'); return; }

  if (!getApiKey()) { openSettingsModal(); return; }

  const btn       = document.getElementById('analyze-btn');
  btn.disabled    = true;
  const container = document.getElementById('match-results');
  container.innerHTML = `<div class="loading-box">
    <div class="spinner"></div>
    <div>Analyzing ${keys.length} resume${keys.length > 1 ? 's' : ''} with GPT-4o-mini…</div>
  </div>`;

  try {
    const resumes = keys.map(k => ({ name: k, content: vault[k].content }));
    const results = await callOpenAI(buildPrompt(jdText, resumes));

    if (!Array.isArray(results)) throw new Error('Unexpected response format from OpenAI.');

    results.forEach(r => {
      if (typeof r.score !== 'number') r.score = 0;
      r.score = Math.max(0, Math.min(100, Math.round(r.score)));
      if (!Array.isArray(r.matched)) r.matched = [];
      if (!Array.isArray(r.close))   r.close   = [];
      if (!Array.isArray(r.missing)) r.missing  = [];
    });

    results.sort((a, b) => b.score - a.score);
    state.matchResults = results;
    renderMatchResults(results);
  } catch (err) {
    container.innerHTML = `<div class="error-box">
      <strong>Error:</strong> ${escH(err.message)}
    </div>`;
  } finally {
    btn.disabled = false;
  }
}

function renderMatchResults(results) {
  const container = document.getElementById('match-results');
  if (!results.length) { container.innerHTML = ''; return; }

  const allLow = results.every(r => r.score < 50);
  let html = `<div class="match-results-header">
    <div class="match-results-title">Results</div>
    <div style="font-size:12px;color:var(--text-dim)">${results.length} resume${results.length > 1 ? 's' : ''} analyzed</div>
  </div>`;

  if (allLow) {
    html += `<div class="warn-banner"><span>⚠️</span>
      <span>No resume scores above 50%. Consider tailoring before applying.</span>
    </div>`;
  }

  results.forEach((r, i) => {
    const cls   = r.score >= 70 ? 'hi' : r.score >= 50 ? 'md' : 'lo';
    const isBest = i === 0 && !allLow;
    html += `<div class="match-card ${isBest ? 'best-card' : r.score < 50 ? 'warn-card' : ''}">
      ${isBest ? '<div class="best-pill">★ Best Match</div>' : ''}
      <div class="match-card-top">
        <div class="match-card-name">${escH(r.name)}</div>
        <div class="score-num ${cls}">${r.score}%</div>
      </div>
      <div class="progress-track"><div class="progress-fill ${cls}" style="width:${r.score}%"></div></div>
      <div class="match-stats">
        <span><span class="stat-dot g"></span>${r.matched.length} matched</span>
        <span><span class="stat-dot y"></span>${r.close.length} close</span>
        <span><span class="stat-dot r"></span>${r.missing.length} missing</span>
      </div>
      <button class="btn btn-ghost open-diff-btn" data-action="open-diff" data-name="${escH(r.name)}">
        Open in Editor with Diff →
      </button>
    </div>`;
  });

  container.innerHTML = html;
}

document.getElementById('analyze-btn').addEventListener('click', runMatch);

document.getElementById('match-results').addEventListener('click', e => {
  const btn = e.target.closest('[data-action="open-diff"]');
  if (!btn) return;
  state.editorResume = btn.dataset.name;
  switchTab('editor');
});
