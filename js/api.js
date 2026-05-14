'use strict';

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';

function buildPrompt(jdText, resumes) {
  const blocks = resumes.map((r, i) =>
    `RESUME ${i + 1}: "${r.name}"\n${'='.repeat(40)}\n${r.content}\n${'='.repeat(40)}`
  ).join('\n\n');

  return `You are an expert technical recruiter. Analyze how well each resume matches the job description.

JOB DESCRIPTION:
${'='.repeat(40)}
${jdText}
${'='.repeat(40)}

${blocks}

Return a JSON array with exactly ${resumes.length} object(s), one per resume in the same order.
Each object must follow this exact schema:
{
  "name": "<exact resume name as provided>",
  "score": <integer 0-100>,
  "matched": ["<keyword or skill present in both JD and resume>"],
  "close": [
    {
      "jd_term": "<term from JD>",
      "resume_term": "<what the resume currently says>",
      "suggestion": "<specific one-line rewrite suggestion>",
      "example": "<a full reworded bullet point or phrase the user can copy-paste directly into their resume>"
    }
  ],
  "missing": ["<important JD requirement not found in this resume>"]
}

Scoring: 90+ near-perfect, 70-89 strong, 50-69 moderate, <50 poor.
matched: exact or functionally identical terms found in both.
close: semantically related but differently worded — give a concrete suggestion and a full reworded bullet/phrase the user can copy-paste directly into their resume.
missing: specific skills, tools, or requirements from the JD absent in this resume.
Focus on technical keywords, tools, frameworks, methodologies.
Return ONLY the JSON array, no markdown fences, no explanation.`;
}

async function callOpenAI(prompt) {
  const key = getApiKey();
  if (!key) throw new Error('No API key. Open Settings (gear icon) to add your OpenAI API key.');

  const resp = await fetch(OPENAI_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You are an expert technical recruiter. Respond with valid JSON only.' },
        { role: 'user',   content: prompt },
      ],
    }),
  });

  if (!resp.ok) {
    let msg = `API error ${resp.status}`;
    try { const e = await resp.json(); msg = e.error?.message || msg; } catch { }
    throw new Error(msg);
  }

  const data    = await resp.json();
  const rawText = data.choices?.[0]?.message?.content || '';
  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
  const parsed  = JSON.parse(cleaned);
  return Array.isArray(parsed) ? parsed : (parsed.resumes || parsed.results || Object.values(parsed)[0]);
}
