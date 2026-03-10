/* ═══════════════════════════════════════════════════════
   ResumeAI — Main Application JavaScript
   ═══════════════════════════════════════════════════════ */

'use strict';

// ────────────────────────────────────────────────────────
//  TAB NAVIGATION
// ────────────────────────────────────────────────────────
function switchTab(tabName) {
  document.querySelectorAll('.tab-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  const section = document.getElementById(`tab-${tabName}`);
  if (section) section.classList.add('active');
  const tab = document.querySelector(`[data-tab="${tabName}"]`);
  if (tab) tab.classList.add('active');
  window.scrollTo(0, 0);
}

document.querySelectorAll('.nav-tab').forEach(tab => {
  tab.addEventListener('click', () => switchTab(tab.dataset.tab));
});

// ────────────────────────────────────────────────────────
//  LOADING OVERLAY
// ────────────────────────────────────────────────────────
function showLoading(text = 'Processing...') {
  document.getElementById('loadingText').textContent = text;
  document.getElementById('loadingOverlay').classList.add('active');
}
function hideLoading() {
  document.getElementById('loadingOverlay').classList.remove('active');
}

// ────────────────────────────────────────────────────────
//  BUILDER — STATE & STEPS
// ────────────────────────────────────────────────────────
let currentStep = 0;
const totalSteps = 6;
let experiences = [];
let educations = [];

function changeStep(dir) {
  const newStep = currentStep + dir;
  if (newStep < 0 || newStep >= totalSteps) return;

  document.getElementById(`step-${currentStep}`).classList.remove('active');
  document.querySelectorAll('.pstep').forEach((p, i) => {
    p.classList.remove('active');
    if (i < newStep) p.classList.add('done');
    else p.classList.remove('done');
  });

  currentStep = newStep;
  document.getElementById(`step-${currentStep}`).classList.add('active');
  document.querySelectorAll('.pstep')[currentStep].classList.add('active');

  const fill = ((currentStep + 1) / totalSteps * 100);
  document.getElementById('progressFill').style.width = fill + '%';

  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const genBtn = document.getElementById('generateBtn');

  prevBtn.style.display = currentStep > 0 ? 'inline-flex' : 'none';

  if (currentStep === totalSteps - 1) {
    nextBtn.classList.add('hidden');
    genBtn.classList.remove('hidden');
  } else {
    nextBtn.classList.remove('hidden');
    genBtn.classList.add('hidden');
  }

  updatePreview();
}

// ── ADD EXPERIENCE ──
function addExperience() {
  const id = Date.now();
  experiences.push({ id, company: '', title: '', start: '', end: '', bullets: '' });
  renderExperiences();
}

function renderExperiences() {
  const list = document.getElementById('experienceList');
  list.innerHTML = '';
  experiences.forEach((exp, i) => {
    list.innerHTML += `
      <div class="exp-item" id="exp-${exp.id}">
        <button class="item-remove" onclick="removeExperience(${exp.id})">✕</button>
        <div class="form-grid-2">
          <div class="field-group">
            <label>Job Title</label>
            <input type="text" value="${exp.title}" placeholder="Software Engineer"
              onchange="experiences[${i}].title = this.value; updatePreview()" />
          </div>
          <div class="field-group">
            <label>Company</label>
            <input type="text" value="${exp.company}" placeholder="Google"
              onchange="experiences[${i}].company = this.value; updatePreview()" />
          </div>
          <div class="field-group">
            <label>Start Date</label>
            <input type="text" value="${exp.start}" placeholder="Jan 2021"
              onchange="experiences[${i}].start = this.value; updatePreview()" />
          </div>
          <div class="field-group">
            <label>End Date</label>
            <input type="text" value="${exp.end}" placeholder="Present"
              onchange="experiences[${i}].end = this.value; updatePreview()" />
          </div>
        </div>
        <div class="field-group">
          <label>Key Achievements (one per line)</label>
          <textarea rows="3" placeholder="• Increased performance by 40%&#10;• Led team of 5 engineers"
            onchange="experiences[${i}].bullets = this.value; updatePreview()">${exp.bullets}</textarea>
        </div>
        <button class="btn-ai" onclick="enhanceBullets(${i})" style="margin-top:0.5rem">
          <span class="ai-spark">✦</span> AI-Enhance Bullets
        </button>
      </div>`;
  });
}

function removeExperience(id) {
  experiences = experiences.filter(e => e.id !== id);
  renderExperiences();
  updatePreview();
}

async function enhanceBullets(index) {
  const exp = experiences[index];
  if (!exp.bullets.trim()) { alert('Please add some bullet points first'); return; }
  showLoading('Enhancing with AI...');
  try {
    const resp = await fetch('/api/generate-resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        section: 'experience',
        data: { title: exp.title, company: exp.company, bullets: exp.bullets },
        jobTitle: document.getElementById('jobTitle').value
      })
    });
    const data = await resp.json();
    const items = JSON.parse(data.content);
    experiences[index].bullets = items.join('\n');
    renderExperiences();
    updatePreview();
  } catch (e) { alert('Enhancement failed: ' + e.message); }
  hideLoading();
}

// ── ADD EDUCATION ──
function addEducation() {
  const id = Date.now();
  educations.push({ id, degree: '', school: '', year: '', gpa: '', startYear: '', field: '', coursework: '' });
  renderEducations();
}

function renderEducations() {
  const list = document.getElementById('educationList');
  if (!list) return;
  if (educations.length === 0) {
    list.innerHTML = '<p style="color:var(--text-dim);font-size:0.85rem;margin-bottom:1rem">No education added yet. Click the button below to add.</p>';
    return;
  }
  list.innerHTML = '';
  educations.forEach((edu, i) => {
    const item = document.createElement('div');
    item.className = 'edu-item';
    item.id = `edu-${edu.id}`;
    item.innerHTML = `
      <button class="item-remove" onclick="removeEducation(${edu.id})">✕</button>
      <div class="form-grid-2">
        <div class="field-group">
          <label>Degree / Qualification</label>
          <input type="text" placeholder="B.S. Computer Science" value="${escapeAttr(edu.degree)}" data-edu-id="${edu.id}" data-field="degree" />
        </div>
        <div class="field-group">
          <label>School / University</label>
          <input type="text" placeholder="MIT, Stanford, IIT Delhi..." value="${escapeAttr(edu.school)}" data-edu-id="${edu.id}" data-field="school" />
        </div>
        <div class="field-group">
          <label>Start Year</label>
          <input type="text" placeholder="2018" value="${escapeAttr(edu.startYear || '')}" data-edu-id="${edu.id}" data-field="startYear" />
        </div>
        <div class="field-group">
          <label>Graduation Year</label>
          <input type="text" placeholder="2022" value="${escapeAttr(edu.year)}" data-edu-id="${edu.id}" data-field="year" />
        </div>
        <div class="field-group">
          <label>Grade / GPA (optional)</label>
          <input type="text" placeholder="3.8/4.0 or First Class" value="${escapeAttr(edu.gpa)}" data-edu-id="${edu.id}" data-field="gpa" />
        </div>
        <div class="field-group">
          <label>Field of Study</label>
          <input type="text" placeholder="Computer Science, Business..." value="${escapeAttr(edu.field || '')}" data-edu-id="${edu.id}" data-field="field" />
        </div>
      </div>
      <div class="field-group" style="margin-top:0.5rem">
        <label>Relevant Coursework / Achievements (optional)</label>
        <input type="text" placeholder="Data Structures, Machine Learning, Dean's List..." value="${escapeAttr(edu.coursework || '')}" data-edu-id="${edu.id}" data-field="coursework" />
      </div>`;
    // Attach live input listeners
    item.querySelectorAll('input').forEach(inp => {
      inp.addEventListener('input', () => {
        const idx = educations.findIndex(e => e.id === edu.id);
        if (idx !== -1) {
          educations[idx][inp.dataset.field] = inp.value;
          updatePreview();
        }
      });
    });
    list.appendChild(item);
  });
}

function removeEducation(id) {
  educations = educations.filter(e => e.id !== id);
  renderEducations();
  updatePreview();
}

// ── AI GENERATE SUMMARY ──
async function generateSummary() {
  const jobTitleVal = document.getElementById('targetJobTitle').value.trim()
    || document.getElementById('jobTitle').value.trim();

  if (!jobTitleVal) {
    showToast('⚠️ Please enter a job title first (step 1 or the Target Job Title field)', 'warn');
    return;
  }

  showLoading('AI is writing your professional summary...');
  try {
    const resp = await fetch('/api/generate-resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        section: 'summary',
        jobTitle: jobTitleVal,
        data: {
          name: `${document.getElementById('firstName').value} ${document.getElementById('lastName').value}`.trim(),
          title: document.getElementById('jobTitle').value,
          skills: document.getElementById('techSkills').value,
          experience: experiences.map(e => `${e.title} at ${e.company}`).filter(x => x.trim() !== ' at ').join(', ') || 'various roles'
        }
      })
    });
    const data = await resp.json();
    if (!data.success) throw new Error(data.error || 'API error');
    document.getElementById('summary').value = data.content.trim();
    updatePreview();
    showToast('✅ Summary generated successfully!', 'success');
  } catch (e) {
    showToast('❌ Generation failed: ' + e.message, 'error');
    console.error('generateSummary error:', e);
  }
  hideLoading();
}

// ── AI ENHANCE SKILLS ──
async function generateSkills() {
  const jobTitleVal = document.getElementById('jobTitle').value.trim();
  if (!jobTitleVal) {
    showToast('⚠️ Please enter your job title first (step 1)', 'warn');
    return;
  }
  showLoading('AI is generating relevant skills...');
  try {
    const resp = await fetch('/api/generate-resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        section: 'skills',
        jobTitle: jobTitleVal,
        data: {
          current: document.getElementById('techSkills').value,
          soft: document.getElementById('softSkills').value,
          tools: document.getElementById('tools').value
        }
      })
    });
    const data = await resp.json();
    if (!data.success) throw new Error(data.error || 'API error');
    let parsed;
    try {
      parsed = JSON.parse(data.content.replace(/```json|```/g, '').trim());
    } catch { throw new Error('Could not parse skill suggestions'); }
    if (parsed.technical) document.getElementById('techSkills').value = parsed.technical.join(', ');
    if (parsed.soft) document.getElementById('softSkills').value = parsed.soft.join(', ');
    if (parsed.tools) document.getElementById('tools').value = parsed.tools.join(', ');
    updatePreview();
    showToast('✅ Skills enhanced!', 'success');
  } catch (e) {
    showToast('❌ Enhancement failed: ' + e.message, 'error');
    console.error('generateSkills error:', e);
  }
  hideLoading();
}

// ── LIVE PREVIEW ──
function updatePreview() {
  const first = document.getElementById('firstName').value;
  const last = document.getElementById('lastName').value;
  const title = document.getElementById('jobTitle').value;
  const email = document.getElementById('email').value;
  const phone = document.getElementById('phone').value;
  const location = document.getElementById('location').value;
  const linkedin = document.getElementById('linkedin').value;
  const portfolio = document.getElementById('portfolio').value;
  const summary = document.getElementById('summary').value;
  const techSkills = document.getElementById('techSkills').value;
  const softSkills = document.getElementById('softSkills').value;
  const tools = document.getElementById('tools').value;
  const languages = document.getElementById('languages').value;
  const certs = document.getElementById('certifications').value;

  if (!first && !last) {
    document.getElementById('resumeDoc').innerHTML = `
      <div class="preview-placeholder">
        <span>◈</span>
        <p>Your resume preview will appear here as you fill in your details</p>
      </div>`;
    return;
  }

  const fullName = `${first} ${last}`.trim();
  const contactItems = [email, phone, location, linkedin, portfolio].filter(Boolean);

  const expHTML = experiences.length ? `
    <div class="rdoc-section">
      <div class="rdoc-section-title">Work Experience</div>
      ${experiences.map(exp => `
        <div class="rdoc-exp-item">
          <div class="rdoc-exp-header">
            <div>
              <div class="rdoc-job-title">${exp.title}</div>
              <div class="rdoc-company">${exp.company}</div>
            </div>
            <div class="rdoc-date">${exp.start}${exp.end ? ' – ' + exp.end : ''}</div>
          </div>
          ${exp.bullets ? `<ul class="rdoc-bullets">${exp.bullets.split('\n').filter(Boolean).map(b => `<li>${b.replace(/^•\s*/, '')}</li>`).join('')}</ul>` : ''}
        </div>`).join('')}
    </div>` : '';

  const eduHTML = educations.filter(e => e.degree || e.school).length ? `
    <div class="rdoc-section">
      <div class="rdoc-section-title">Education</div>
      ${educations.filter(e => e.degree || e.school).map(edu => `
        <div class="rdoc-exp-item">
          <div class="rdoc-exp-header">
            <div>
              <div class="rdoc-job-title">${edu.degree}${edu.field ? ` — ${edu.field}` : ''}</div>
              <div class="rdoc-company">${edu.school}</div>
            </div>
            <div class="rdoc-date">${edu.startYear ? edu.startYear + ' – ' : ''}${edu.year}${edu.gpa ? ' | ' + edu.gpa : ''}</div>
          </div>
          ${edu.coursework ? `<div style="font-size:0.72rem;color:#555;margin-top:3px">Relevant: ${edu.coursework}</div>` : ''}
        </div>`).join('')}
    </div>` : '';

  const allSkills = [techSkills, softSkills, tools, languages].filter(Boolean).join(', ').split(',').map(s => s.trim()).filter(Boolean);
  const skillsHTML = allSkills.length ? `
    <div class="rdoc-section">
      <div class="rdoc-section-title">Skills</div>
      <div class="rdoc-skills-wrap">${allSkills.map(s => `<span class="rdoc-skill-tag">${s}</span>`).join('')}</div>
    </div>` : '';

  const certsHTML = certs ? `
    <div class="rdoc-section">
      <div class="rdoc-section-title">Certifications</div>
      <ul class="rdoc-bullets">${certs.split('\n').filter(Boolean).map(c => `<li>${c}</li>`).join('')}</ul>
    </div>` : '';

  document.getElementById('resumeDoc').innerHTML = `
    <div class="rdoc-header">
      <div class="rdoc-name">${fullName}</div>
      ${title ? `<div class="rdoc-title">${title}</div>` : ''}
      <div class="rdoc-contact">${contactItems.map(c => `<span>${c}</span>`).join('')}</div>
    </div>
    ${summary ? `<div class="rdoc-section"><div class="rdoc-section-title">Professional Summary</div><p style="font-size:0.78rem;color:#374151;line-height:1.6">${summary}</p></div>` : ''}
    ${expHTML}
    ${eduHTML}
    ${skillsHTML}
    ${certsHTML}`;
}

// Add listeners for real-time preview
document.addEventListener('DOMContentLoaded', () => {
  ['firstName','lastName','jobTitle','email','phone','location','linkedin','portfolio','summary',
   'techSkills','softSkills','tools','languages','certifications','projects','awards','interests'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', updatePreview);
  });

  // Pre-populate one experience and one education entry
  addExperience();
  addEducation();

  updatePreview();
});

// ── GENERATE FINAL RESUME ──
async function generateResume() {
  updatePreview();
  showLoading('Building your ATS-optimized resume...');
  await new Promise(r => setTimeout(r, 1500));
  hideLoading();
  switchTab('builder');
  // Jump to preview
  document.querySelector('.builder-preview').scrollIntoView({ behavior: 'smooth' });
}

// ── DOWNLOAD PDF ──
function downloadResumePDF() {
  const first = document.getElementById('firstName').value || 'Resume';
  const last = document.getElementById('lastName').value || '';
  const doc = document.getElementById('resumeDoc').cloneNode(true);

  // Create print-friendly version
  const win = window.open('', '_blank');
  win.document.write(`
    <!DOCTYPE html><html><head>
    <meta charset="UTF-8">
    <title>${first} ${last} - Resume</title>
    <link href="https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500;600&display=swap" rel="stylesheet" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: 'DM Sans', sans-serif; font-size: 11px; color: #1a1a2e; padding: 2rem; line-height: 1.5; }
      h1,h2,h3 { font-family: 'Syne', sans-serif; }
      .rdoc-header { border-bottom: 2px solid #1a1a2e; padding-bottom: 0.75rem; margin-bottom: 0.75rem; }
      .rdoc-name { font-size: 22px; font-weight: 800; }
      .rdoc-title { color: #6366f1; font-weight: 600; font-size: 12px; margin: 2px 0; }
      .rdoc-contact { display: flex; flex-wrap: wrap; gap: 6px; font-size: 10px; color: #555; }
      .rdoc-contact span::after { content: ' •'; color: #ccc; }
      .rdoc-contact span:last-child::after { content: ''; }
      .rdoc-section { margin-bottom: 12px; }
      .rdoc-section-title { font-family: 'Syne', sans-serif; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; border-bottom: 1px solid #e5e7eb; padding-bottom: 3px; margin-bottom: 8px; }
      .rdoc-exp-item { margin-bottom: 10px; }
      .rdoc-exp-header { display: flex; justify-content: space-between; }
      .rdoc-job-title { font-weight: 700; font-size: 11px; }
      .rdoc-company { color: #6366f1; font-size: 10px; }
      .rdoc-date { color: #888; font-size: 10px; }
      .rdoc-bullets { padding-left: 14px; margin-top: 4px; }
      .rdoc-bullets li { margin-bottom: 2px; }
      .rdoc-skills-wrap { display: flex; flex-wrap: wrap; gap: 4px; }
      .rdoc-skill-tag { padding: 2px 8px; background: #f3f4f6; border: 1px solid #e5e7eb; font-size: 10px; border-radius: 4px; }
    </style></head><body>`);
  win.document.write(doc.innerHTML);
  win.document.write('</body></html>');
  win.document.close();
  win.onload = () => { win.print(); };
}

// ────────────────────────────────────────────────────────
//  ANALYZER
// ────────────────────────────────────────────────────────
let uploadedFile = null;

function handleFileUpload(input) {
  uploadedFile = input.files[0];
  if (uploadedFile) {
    const zone = document.getElementById('uploadZone');
    zone.classList.add('has-file');
    zone.querySelector('h3').textContent = `✓ ${uploadedFile.name}`;
    zone.querySelector('p').textContent = `${(uploadedFile.size / 1024).toFixed(0)} KB`;
  }
}

// Drag & Drop
const uploadZone = document.getElementById('uploadZone');
if (uploadZone) {
  uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.style.borderColor = 'var(--accent)'; });
  uploadZone.addEventListener('dragleave', () => { uploadZone.style.borderColor = ''; });
  uploadZone.addEventListener('drop', e => {
    e.preventDefault();
    uploadZone.style.borderColor = '';
    const file = e.dataTransfer.files[0];
    if (file) { uploadedFile = file; uploadZone.classList.add('has-file'); uploadZone.querySelector('h3').textContent = `✓ ${file.name}`; }
  });
}

async function analyzeResume() {
  const textInput = document.getElementById('resumeText').value.trim();
  const jobDesc = document.getElementById('jobDescText').value.trim();

  if (!uploadedFile && !textInput) {
    showToast('⚠️ Please upload a resume file or paste resume text first.', 'warn');
    return;
  }

  const resultsPanel = document.getElementById('analyzerResults');
  resultsPanel.innerHTML = `
    <div class="results-placeholder">
      <div class="loading-spinner" style="margin-bottom:1rem"></div>
      <h3>Analyzing your resume...</h3>
      <p>AI is checking ATS compatibility, keywords, formatting and more.</p>
    </div>`;

  const btn = document.getElementById('analyzeBtn');
  btn.disabled = true;
  btn.textContent = '⏳ Analyzing...';

  try {
    const formData = new FormData();
    if (uploadedFile) {
      formData.append('resume', uploadedFile);
    } else {
      formData.append('text', textInput);
    }
    if (jobDesc) formData.append('jobDescription', jobDesc);

    const resp = await fetch('/api/analyze-resume', { method: 'POST', body: formData });
    const data = await resp.json();

    if (!data.success) throw new Error(data.error || 'Analysis failed');
    renderAnalysisResults(data.analysis);
    showToast('✅ ATS analysis complete!', 'success');
  } catch (e) {
    resultsPanel.innerHTML = `
      <div class="results-placeholder">
        <div style="font-size:2.5rem">❌</div>
        <h3>Analysis Failed</h3>
        <p style="color:var(--danger)">${e.message}</p>
        <p style="margin-top:0.5rem;font-size:0.8rem;color:var(--text-dim)">Make sure your ANTHROPIC_API_KEY is set in your .env file and the server is running.</p>
      </div>`;
    console.error('analyzeResume error:', e);
  }

  btn.disabled = false;
  btn.innerHTML = '<span class="ai-spark">✦</span> Analyze My Resume';
}

function renderAnalysisResults(a) {
  const scoreColor = a.atsScore >= 80 ? '#10b981' : a.atsScore >= 60 ? '#f59e0b' : '#ff4d6d';
  const gradeColor = a.overallGrade.startsWith('A') ? '#10b981' : a.overallGrade.startsWith('B') ? '#00d9ff' : '#f59e0b';
  const circumference = 2 * Math.PI * 44;
  const dash = (a.atsScore / 100) * circumference;

  const sectionOrder = ['contactInfo','summary','experience','education','skills','formatting','keywords'];
  const sectionLabels = { contactInfo: 'Contact Info', summary: 'Summary', experience: 'Experience', education: 'Education', skills: 'Skills', formatting: 'Formatting', keywords: 'Keywords' };

  const sectionsHTML = sectionOrder.map(key => {
    const s = a.sections[key];
    if (!s) return '';
    const cls = s.status === 'good' ? 'ss-good' : s.status === 'warning' ? 'ss-warn' : 'ss-crit';
    return `
      <div class="section-score-item">
        <div class="ss-label">${sectionLabels[key]}</div>
        <div class="ss-bar"><div class="ss-fill ${cls}" style="width:${s.score}%"></div></div>
        <div class="ss-score" style="color:${cls === 'ss-good' ? 'var(--success)' : cls === 'ss-warn' ? 'var(--warn)' : 'var(--danger)'}">${s.score}</div>
      </div>
      <div style="font-size:0.75rem;color:var(--text-dim);margin-bottom:0.5rem;padding-left:0;grid-column:1/-1;margin-top:-0.25rem">${s.feedback}</div>`;
  }).join('');

  const issuesHTML = (a.criticalIssues || []).map(i => `
    <li class="issue-item"><span class="icon">⚠️</span><span>${i}</span></li>`).join('');

  const improvHTML = (a.improvements || []).map(i => `
    <li class="issue-item"><span class="icon">💡</span><span>${i}</span></li>`).join('');

  const strengthsHTML = (a.strengths || []).map(s => `
    <li class="issue-item"><span class="icon">✅</span><span>${s}</span></li>`).join('');

  const foundKW = (a.foundKeywords || []).slice(0, 15).map(k => `<span class="kw-found">${k}</span>`).join('');
  const missingKW = (a.missingKeywords || []).slice(0, 10).map(k => `<span class="kw-missing">${k}</span>`).join('');

  document.getElementById('analyzerResults').innerHTML = `
    <div class="ats-score-header">
      <div class="ats-score-ring">
        <svg width="100" height="100" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="44" fill="none" stroke="var(--bg4)" stroke-width="8" />
          <circle cx="50" cy="50" r="44" fill="none" stroke="${scoreColor}" stroke-width="8"
            stroke-dasharray="${dash} ${circumference}" stroke-linecap="round" />
        </svg>
        <div class="score-text">
          <span class="score-num" style="color:${scoreColor}">${a.atsScore}</span>
          <span class="score-pct">/ 100</span>
        </div>
      </div>
      <div class="ats-grade">
        <div class="grade-badge" style="color:${gradeColor}">${a.overallGrade}</div>
        <div class="grade-label">Overall Grade</div>
        <p class="ats-summary">${a.summary}</p>
      </div>
    </div>

    <h4 style="font-size:0.85rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:1rem">Section Breakdown</h4>
    <div class="section-scores" style="display:grid;grid-template-columns:110px 1fr 40px;gap:0.4rem 0.75rem;align-items:center;margin-bottom:2rem">
      ${sectionsHTML}
    </div>

    ${issuesHTML ? `<div class="result-section"><h4 style="color:var(--danger)">⚠️ Critical Issues</h4><ul class="issue-list">${issuesHTML}</ul></div>` : ''}

    <div class="result-section">
      <h4 style="color:var(--warn)">💡 Improvements</h4>
      <ul class="improvement-list">${improvHTML}</ul>
    </div>

    ${strengthsHTML ? `<div class="result-section"><h4 style="color:var(--success)">✅ Strengths</h4><ul class="improvement-list">${strengthsHTML}</ul></div>` : ''}

    ${foundKW || missingKW ? `
    <div class="result-section">
      <h4>🔑 Keywords Analysis</h4>
      ${foundKW ? `<p style="font-size:0.75rem;color:var(--text-dim);margin-bottom:0.5rem">Found:</p><div class="keyword-chips" style="margin-bottom:0.75rem">${foundKW}</div>` : ''}
      ${missingKW ? `<p style="font-size:0.75rem;color:var(--text-dim);margin-bottom:0.5rem">Missing / Recommended:</p><div class="keyword-chips">${missingKW}</div>` : ''}
    </div>` : ''}

    ${a.atsOptimizedVersion ? `
    <div class="result-section">
      <h4>✦ AI-Optimized Summary</h4>
      <div class="optimized-box"><p>${a.atsOptimizedVersion}</p></div>
    </div>` : ''}

    <button class="btn-primary" style="width:100%;margin-top:1rem" onclick="switchTab('builder')">
      Build Optimized Resume →
    </button>`;
}

// ────────────────────────────────────────────────────────
//  INTERVIEW
// ────────────────────────────────────────────────────────
let interviewState = {
  questions: [],
  currentIndex: 0,
  history: [],
  interviewData: null,
  mediaStream: null,
  recognition: null,
  isRecording: false,
  currentTranscript: '',
  isSpeaking: false
};

async function startInterview() {
  const jobTitle = document.getElementById('ivJobTitle').value.trim() || 'Software Engineer';
  const jobLevel = document.getElementById('ivJobLevel').value;
  const numQ = parseInt(document.getElementById('ivQuestions').value) || 8;
  const resumeText = document.getElementById('ivResume').value.trim();

  showLoading('Preparing your personalized interview...');

  try {
    // Request camera + microphone
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }).catch(() => null);
    interviewState.mediaStream = stream;
    if (stream) {
      document.getElementById('userVideo').srcObject = stream;
    } else {
      document.getElementById('userVideo').style.background = '#111';
    }

    const resp = await fetch('/api/interview/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobTitle, jobLevel, resumeText })
    });
    const data = await resp.json();
    if (!data.success) throw new Error(data.error);

    const iv = data.interview;
    interviewState.questions = [iv.firstQuestion, ...iv.questionPlan].slice(0, numQ);
    interviewState.currentIndex = 0;
    interviewState.history = [];
    interviewState.interviewData = iv;

    // Update UI
    document.getElementById('ivCompanyName').textContent = iv.companyName;
    document.getElementById('ivJobDisplay').textContent = jobTitle;
    document.getElementById('ivInterviewerName').textContent = iv.interviewerName;
    document.getElementById('ivQuestionCounter').textContent = `Question 1 / ${interviewState.questions.length}`;
    document.getElementById('ivProgFill').style.width = '0%';

    document.getElementById('interviewSetup').classList.add('hidden');
    document.getElementById('interviewRoom').classList.remove('hidden');
    document.getElementById('interviewResults').classList.add('hidden');

    displayQuestion(0, iv.greeting);
    setupSpeechRecognition();
  } catch (e) {
    alert('Failed to start interview: ' + e.message);
  }

  hideLoading();
}

function displayQuestion(index, greeting) {
  const q = interviewState.questions[index];
  const text = greeting ? `${greeting}\n\n${q}` : q;
  document.getElementById('currentQuestion').textContent = q;
  document.getElementById('qNum').textContent = index + 1;
  document.getElementById('ivQuestionCounter').textContent = `Question ${index + 1} / ${interviewState.questions.length}`;
  document.getElementById('ivProgFill').style.width = `${((index) / interviewState.questions.length) * 100}%`;

  // Reset answer area
  document.getElementById('transcriptText').textContent = '';
  document.getElementById('transcriptText').className = '';
  document.getElementById('submitAnsBtn').disabled = true;
  document.getElementById('aiFeedbackBox').style.display = 'none';
  document.getElementById('answerStatus').textContent = '';
  interviewState.currentTranscript = '';

  // AI speaks the question
  speakText(greeting ? `Welcome! ${greeting} Here's my first question: ${q}` : q);
}

// ── SPEECH SYNTHESIS ──
function speakText(text) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.95; utterance.pitch = 1; utterance.volume = 1;

  // Try to find a good voice
  const voices = window.speechSynthesis.getVoices();
  const preferred = voices.find(v => v.name.includes('Google') && v.lang.startsWith('en'))
    || voices.find(v => v.lang.startsWith('en-US'))
    || voices[0];
  if (preferred) utterance.voice = preferred;

  interviewState.isSpeaking = true;
  document.getElementById('avatarMouth').classList.add('talking');
  document.querySelectorAll('.ring').forEach(r => r.classList.add('active'));

  utterance.onend = () => {
    interviewState.isSpeaking = false;
    document.getElementById('avatarMouth').classList.remove('talking');
    document.querySelectorAll('.ring').forEach(r => r.classList.remove('active'));
  };

  window.speechSynthesis.speak(utterance);
}

// ── SPEECH RECOGNITION ──
function setupSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    document.getElementById('micBtn').textContent = '⌨️ Type answer instead';
    document.getElementById('micBtn').onclick = enableTypingMode;
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-US';
  interviewState.recognition = recognition;

  recognition.onresult = (event) => {
    let interim = '';
    let final = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      if (event.results[i].isFinal) final += event.results[i][0].transcript + ' ';
      else interim += event.results[i][0].transcript;
    }
    interviewState.currentTranscript += final;
    const displayText = interviewState.currentTranscript + interim;
    const el = document.getElementById('transcriptText');
    el.textContent = displayText || '';
    el.className = displayText ? '' : 'transcript-placeholder';
    document.getElementById('submitAnsBtn').disabled = !interviewState.currentTranscript.trim();
  };

  recognition.onerror = (e) => {
    if (e.error !== 'aborted') {
      document.getElementById('answerStatus').textContent = 'Mic error: ' + e.error + '. Type your answer instead.';
      enableTypingMode();
    }
  };
}

function enableTypingMode() {
  const area = document.getElementById('voice-input-area');
  const transcript = document.getElementById('transcriptBox');
  transcript.innerHTML = '<textarea id="typedAnswer" rows="4" placeholder="Type your answer here..." style="width:100%;background:transparent;border:none;color:var(--text);font-size:0.875rem;resize:none;outline:none" oninput="interviewState.currentTranscript=this.value;document.getElementById(\'submitAnsBtn\').disabled=!this.value.trim()"></textarea>';
}

function toggleRecording() {
  if (!interviewState.recognition) { enableTypingMode(); return; }

  if (interviewState.isRecording) {
    interviewState.recognition.stop();
    interviewState.isRecording = false;
    document.getElementById('micBtn').classList.remove('recording');
    document.getElementById('micLabel').textContent = 'Start Speaking';
    document.getElementById('recIndicator').style.display = 'none';
  } else {
    interviewState.currentTranscript = '';
    interviewState.recognition.start();
    interviewState.isRecording = true;
    document.getElementById('micBtn').classList.add('recording');
    document.getElementById('micLabel').textContent = 'Stop Recording';
    document.getElementById('recIndicator').style.display = 'flex';
  }
}

async function submitAnswer() {
  const answer = interviewState.currentTranscript.trim()
    || document.getElementById('typedAnswer')?.value?.trim();

  if (!answer) { alert('Please provide an answer first'); return; }

  if (interviewState.isRecording) toggleRecording();

  document.getElementById('submitAnsBtn').disabled = true;
  document.getElementById('answerStatus').textContent = 'AI is evaluating your answer...';

  try {
    const resp = await fetch('/api/interview/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobTitle: document.getElementById('ivJobTitle').value,
        jobLevel: document.getElementById('ivJobLevel').value,
        question: interviewState.questions[interviewState.currentIndex],
        answer,
        history: interviewState.history,
        questionIndex: interviewState.currentIndex,
        totalQuestions: interviewState.questions.length
      })
    });
    const data = await resp.json();
    if (!data.success) throw new Error(data.error);

    const r = data.response;

    // Save to history
    interviewState.history.push({
      question: interviewState.questions[interviewState.currentIndex],
      answer,
      feedback: r.feedback,
      score: r.scoreHint
    });

    // Show feedback
    document.getElementById('aiFeedbackText').textContent = r.feedback;
    document.getElementById('aiFeedbackBox').style.display = 'block';
    document.getElementById('answerStatus').textContent = '';

    speakText(r.feedback);

    if (r.isComplete) {
      setTimeout(() => showResults(r), 2500);
    } else {
      interviewState.currentIndex++;
      const nextQ = r.nextQuestion || interviewState.questions[interviewState.currentIndex];
      if (nextQ) interviewState.questions[interviewState.currentIndex] = nextQ;

      setTimeout(() => displayQuestion(interviewState.currentIndex), 3000);
    }
  } catch (e) {
    document.getElementById('answerStatus').textContent = 'Error: ' + e.message;
    document.getElementById('submitAnsBtn').disabled = false;
  }
}

function showResults(finalResp) {
  if (interviewState.mediaStream) {
    interviewState.mediaStream.getTracks().forEach(t => t.stop());
  }
  window.speechSynthesis && window.speechSynthesis.cancel();

  document.getElementById('interviewRoom').classList.add('hidden');
  document.getElementById('interviewResults').classList.remove('hidden');

  const score = finalResp.overallScore || 75;
  const color = score >= 80 ? 'var(--success)' : score >= 65 ? 'var(--accent)' : 'var(--warn)';

  document.getElementById('finalScoreNum').textContent = score;
  document.getElementById('finalScoreCircle').style.borderColor = color;
  document.getElementById('finalScoreNum').style.color = color;
  document.getElementById('finalAssessmentText').textContent = finalResp.finalAssessment || 'Great job completing the interview!';

  document.getElementById('strengthsList').innerHTML = (finalResp.strengthsShown || []).map(s => `<li>${s}</li>`).join('');
  document.getElementById('improveList').innerHTML = (finalResp.areasToImprove || []).map(a => `<li>${a}</li>`).join('');

  // Q&A Review
  const qaHTML = interviewState.history.map((item, i) => `
    <div class="qa-item">
      <div class="qa-question">Q${i + 1}: ${item.question}</div>
      <div class="qa-answer">${item.answer}</div>
      <div class="qa-score ${item.score || 'good'}">${(item.score || 'good').replace('-', ' ')}</div>
      <div style="font-size:0.75rem;color:var(--text-dim);margin-top:0.4rem">${item.feedback}</div>
    </div>`).join('');
  document.getElementById('qaReview').innerHTML = `<h4 style="font-size:0.875rem;font-weight:700;margin-bottom:1rem">Q&A Review</h4>${qaHTML}`;

  speakText(`Interview complete! ${finalResp.finalAssessment || 'You did great!'}`);
}

function endInterview() {
  if (confirm('End interview early?')) {
    if (interviewState.mediaStream) interviewState.mediaStream.getTracks().forEach(t => t.stop());
    if (interviewState.recognition) interviewState.recognition.stop();
    window.speechSynthesis && window.speechSynthesis.cancel();
    resetInterview();
  }
}

function resetInterview() {
  interviewState = { questions: [], currentIndex: 0, history: [], interviewData: null, mediaStream: null, recognition: null, isRecording: false, currentTranscript: '', isSpeaking: false };
  document.getElementById('interviewSetup').classList.remove('hidden');
  document.getElementById('interviewRoom').classList.add('hidden');
  document.getElementById('interviewResults').classList.add('hidden');
}

// Ensure voices are loaded
if (window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}

// ────────────────────────────────────────────────────────
//  CHAT
// ────────────────────────────────────────────────────────
function toggleChat() {
  const w = document.getElementById('chatWindow');
  w.classList.toggle('open');
  if (w.classList.contains('open')) document.getElementById('chatInput').focus();
}

function openChat() {
  document.getElementById('chatWindow').classList.add('open');
  document.getElementById('chatInput').focus();
}

async function sendChat() {
  const input = document.getElementById('chatInput');
  const msg = input.value.trim();
  if (!msg) return;

  const messages = document.getElementById('chatMessages');
  messages.innerHTML += `<div class="chat-msg user"><p>${escapeHtml(msg)}</p></div>`;
  input.value = '';
  messages.scrollTop = messages.scrollHeight;

  // Loading
  messages.innerHTML += `<div class="chat-msg ai" id="chatLoading"><p>✦ Thinking...</p></div>`;
  messages.scrollTop = messages.scrollHeight;

  try {
    const resp = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: msg })
    });
    const data = await resp.json();
    document.getElementById('chatLoading').remove();
    messages.innerHTML += `<div class="chat-msg ai"><p>${escapeHtml(data.reply || 'Sorry, I could not respond.')}</p></div>`;
  } catch (e) {
    document.getElementById('chatLoading').remove();
    messages.innerHTML += `<div class="chat-msg ai"><p>Connection error. Please check your server.</p></div>`;
  }

  messages.scrollTop = messages.scrollHeight;
}

// ────────────────────────────────────────────────────────
//  TOAST NOTIFICATIONS
// ────────────────────────────────────────────────────────
function showToast(message, type = 'info') {
  const existing = document.querySelector('.toast-notification');
  if (existing) existing.remove();

  const colors = {
    success: 'rgba(16,185,129,0.15)',
    error: 'rgba(255,77,109,0.15)',
    warn: 'rgba(245,158,11,0.15)',
    info: 'rgba(0,217,255,0.15)'
  };
  const borders = {
    success: 'rgba(16,185,129,0.4)',
    error: 'rgba(255,77,109,0.4)',
    warn: 'rgba(245,158,11,0.4)',
    info: 'rgba(0,217,255,0.4)'
  };

  const toast = document.createElement('div');
  toast.className = 'toast-notification';
  toast.textContent = message;
  toast.style.cssText = `
    position:fixed; top:80px; left:50%; transform:translateX(-50%);
    z-index:9999; padding:0.75rem 1.5rem; border-radius:10px;
    background:${colors[type]}; border:1px solid ${borders[type]};
    backdrop-filter:blur(10px); color:var(--text); font-size:0.875rem;
    font-family:'DM Sans',sans-serif; box-shadow:0 8px 30px rgba(0,0,0,0.4);
    animation:slideDown 0.3s ease; white-space:nowrap; max-width:90vw;
    text-align:center;`;
  document.body.appendChild(toast);

  const style = document.createElement('style');
  style.textContent = '@keyframes slideDown{from{opacity:0;transform:translateX(-50%) translateY(-10px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}';
  document.head.appendChild(style);

  setTimeout(() => toast.remove(), 4000);
}

// ── ESCAPE HELPERS ──
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br>');
}

function escapeAttr(str) {
  return (str || '').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
