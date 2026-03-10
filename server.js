require('dotenv').config();
const express = require('express');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const path = require('path');
const cors = require('cors');

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// ─── GROQ CLIENT SETUP ────────────────────────────────────────────────────────
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile'; // Fast, capable Groq model

async function callGroq(systemPrompt, userPrompt, maxTokens = 2000) {
  const messages = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  messages.push({ role: 'user', content: userPrompt });

  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      max_tokens: maxTokens,
      messages,
      temperature: 0.7
    })
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Groq API error ${response.status}: ${err}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

function extractJSON(text) {
  // Strip markdown code fences if present
  const cleaned = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('AI returned unexpected format. Please try again.');
  return JSON.parse(match[0]);
}

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ─── ANALYZE UPLOADED RESUME ──────────────────────────────────────────────────
app.post('/api/analyze-resume', upload.single('resume'), async (req, res) => {
  try {
    let resumeText = '';

    if (req.file) {
      const isPDF = req.file.mimetype === 'application/pdf'
        || req.file.mimetype === 'application/octet-stream'
        || (req.file.originalname && req.file.originalname.toLowerCase().endsWith('.pdf'));

      if (isPDF) {
        try {
          const pdfData = await pdfParse(req.file.buffer);
          resumeText = pdfData.text;
          if (!resumeText || resumeText.trim().length < 50) {
            throw new Error('PDF appears to be scanned/image-based or empty. Please paste the resume text instead.');
          }
        } catch (pdfErr) {
          if (pdfErr.message.includes('scanned')) throw pdfErr;
          resumeText = req.file.buffer.toString('utf-8');
        }
      } else {
        resumeText = req.file.buffer.toString('utf-8');
      }
      if (!resumeText || resumeText.trim().length < 20) {
        throw new Error('Could not extract text from file. Please paste your resume text directly.');
      }
    } else if (req.body.text) {
      resumeText = req.body.text;
    } else {
      return res.status(400).json({ error: 'No resume provided' });
    }

    const jobDescription = req.body.jobDescription || '';

    const prompt = `You are an expert ATS (Applicant Tracking System) resume analyzer. Analyze the following resume and provide a comprehensive ATS compatibility report.

RESUME:
${resumeText}

${jobDescription ? `JOB DESCRIPTION:\n${jobDescription}` : ''}

Provide your analysis in the following JSON format ONLY (no extra text, no markdown):
{
  "atsScore": <number 0-100>,
  "overallGrade": "<A+/A/A-/B+/B/B-/C+/C/F>",
  "summary": "<2-3 sentence overall assessment>",
  "sections": {
    "contactInfo": { "score": <0-100>, "status": "<good/warning/critical>", "feedback": "<specific feedback>" },
    "summary": { "score": <0-100>, "status": "<good/warning/critical>", "feedback": "<specific feedback>" },
    "experience": { "score": <0-100>, "status": "<good/warning/critical>", "feedback": "<specific feedback>" },
    "education": { "score": <0-100>, "status": "<good/warning/critical>", "feedback": "<specific feedback>" },
    "skills": { "score": <0-100>, "status": "<good/warning/critical>", "feedback": "<specific feedback>" },
    "formatting": { "score": <0-100>, "status": "<good/warning/critical>", "feedback": "<specific feedback>" },
    "keywords": { "score": <0-100>, "status": "<good/warning/critical>", "feedback": "<specific feedback>" }
  },
  "criticalIssues": ["<issue1>", "<issue2>"],
  "improvements": ["<improvement1>", "<improvement2>", "<improvement3>"],
  "missingKeywords": ["<keyword1>", "<keyword2>"],
  "foundKeywords": ["<keyword1>", "<keyword2>"],
  "strengths": ["<strength1>", "<strength2>"],
  "atsOptimizedVersion": "<rewritten summary/objective section that is ATS optimized>"
}`;

    const responseText = await callGroq(null, prompt, 2000);
    const analysis = extractJSON(responseText);

    res.json({ success: true, analysis, resumeText: resumeText.substring(0, 500) });
  } catch (err) {
    console.error('Analyze error:', err);
    res.status(500).json({ error: err.message || 'Analysis failed' });
  }
});

// ─── GENERATE ATS-FRIENDLY RESUME CONTENT ─────────────────────────────────────
app.post('/api/generate-resume', async (req, res) => {
  try {
    const { section, data, jobTitle, jobDescription } = req.body;

    const prompts = {
      summary: `Write a powerful, ATS-optimized professional summary for a ${jobTitle || 'professional'} with the following details: ${JSON.stringify(data)}. ${jobDescription ? `Target job: ${jobDescription}` : ''}. Make it 3-4 sentences, keyword-rich, and compelling. Return ONLY the summary text, no extra commentary.`,
      experience: `Rewrite the following job experience bullet points to be ATS-optimized with strong action verbs, quantifiable achievements, and relevant keywords for a ${jobTitle || 'professional'}: ${JSON.stringify(data)}. Return as JSON array only: ["bullet1", "bullet2", ...]`,
      skills: `For a ${jobTitle || 'professional'}, generate a comprehensive list of ATS-friendly technical and soft skills based on: ${JSON.stringify(data)}. ${jobDescription ? `Relevant to: ${jobDescription}` : ''}. Return as JSON only: {"technical": ["skill1"], "soft": ["skill1"], "tools": ["tool1"]}`,
      coverLetter: `Write a compelling, ATS-optimized cover letter for a ${jobTitle} position. Candidate details: ${JSON.stringify(data)}. ${jobDescription ? `Job description: ${jobDescription}` : ''}. Make it professional, keyword-rich, and 3 paragraphs. Return ONLY the cover letter text.`
    };

    const rawContent = await callGroq(null, prompts[section] || prompts.summary, 1000);
    // Strip any markdown code fences
    const content = rawContent.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    res.json({ success: true, content });
  } catch (err) {
    console.error('Generate error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ─── AI INTERVIEW ──────────────────────────────────────────────────────────────
app.post('/api/interview/start', async (req, res) => {
  try {
    const { jobTitle, jobLevel, resumeText } = req.body;

    const prompt = `You are a professional interviewer at a top tech company. Generate an interview plan for a ${jobLevel || 'mid-level'} ${jobTitle || 'Software Engineer'} position.

${resumeText ? `Candidate resume summary: ${resumeText.substring(0, 500)}` : ''}

Return JSON ONLY (no markdown, no extra text):
{
  "greeting": "<warm professional greeting, mention candidate welcome>",
  "firstQuestion": "<first interview question>",
  "questionPlan": ["<q1>", "<q2>", "<q3>", "<q4>", "<q5>", "<q6>", "<q7>", "<q8>"],
  "interviewerName": "<fictional interviewer name>",
  "companyName": "<fictional company name>",
  "tips": ["<tip1>", "<tip2>", "<tip3>"]
}`;

    const responseText = await callGroq(null, prompt, 1000);
    const interview = extractJSON(responseText);
    res.json({ success: true, interview });
  } catch (err) {
    console.error('Interview start error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/interview/respond', async (req, res) => {
  try {
    const { jobTitle, jobLevel, question, answer, history, questionIndex, totalQuestions } = req.body;

    const isLastQuestion = questionIndex >= totalQuestions - 1;
    const historyText = history.map(h => `Q: ${h.question}\nA: ${h.answer}`).join('\n\n');

    const prompt = `You are a professional interviewer conducting a ${jobLevel || 'mid-level'} ${jobTitle || 'Software Engineer'} interview.

Interview history:
${historyText}

Current question: "${question}"
Candidate's answer: "${answer}"

${isLastQuestion ? 'This is the LAST question. Provide closing remarks and a preliminary feedback assessment.' : `This is question ${questionIndex + 1} of ${totalQuestions}.`}

Respond as the interviewer. Return JSON ONLY (no markdown):
{
  "feedback": "<brief 1-2 sentence professional feedback on their answer - be constructive>",
  "followUp": ${isLastQuestion ? 'null' : '"<optional follow-up question or acknowledgment>"'},
  "nextQuestion": ${isLastQuestion ? 'null' : '"<next interview question>"'},
  "isComplete": ${isLastQuestion},
  "scoreHint": "<excellent/good/average/needs-improvement>",
  ${isLastQuestion ? '"finalAssessment": "<overall performance summary 3-4 sentences>", "overallScore": <60-100>, "strengthsShown": ["<s1>","<s2>"], "areasToImprove": ["<a1>","<a2>"]' : '"followUpNeeded": false'}
}`;

    const responseText = await callGroq(null, prompt, 800);
    const response = extractJSON(responseText);
    res.json({ success: true, response });
  } catch (err) {
    console.error('Interview respond error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ─── CHAT ASSISTANT ────────────────────────────────────────────────────────────
app.post('/api/chat', async (req, res) => {
  try {
    const { message, context } = req.body;

    const systemPrompt = `You are ResumeAI, an expert career coach and resume specialist. Help users with resume writing, ATS optimization, interview prep, and career advice. Be concise, practical, and encouraging. ${context || ''}`;

    const reply = await callGroq(systemPrompt, message, 600);
    res.json({ success: true, reply });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ─── SERVE FRONTEND ────────────────────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 AI Resume Builder running on http://localhost:${PORT}`));