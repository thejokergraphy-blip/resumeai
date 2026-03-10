# ◈ ResumeAI — AI-Powered Resume Builder & Interview Coach

A full-stack web application for building ATS-optimized resumes, analyzing existing resumes, and practicing with an AI interview coach. **No login, no signup required.**

---

## 🚀 Features

### ✏️ AI Resume Builder
- Step-by-step resume form with live preview
- AI-generated professional summaries
- AI-enhanced experience bullet points
- AI-suggested skills based on job title
- Print-to-PDF export (ATS-friendly format)

### 🎯 ATS Resume Analyzer
- Upload PDF/TXT resume or paste text
- Detailed ATS compatibility score (0–100)
- Section-by-section breakdown with grades
- Keyword gap analysis vs job description
- Actionable improvement suggestions
- AI-optimized summary generation

### 🎤 AI Interview Coach
- Live **video** (camera) + **voice** (microphone)
- Speech-to-text for spoken answers
- AI interviewer speaks questions aloud (text-to-speech)
- Animated AI avatar with lip-sync effect
- Real-time AI feedback after each answer
- Full Q&A review with scores at end
- Configurable role, level, type (behavioral/technical), and question count

### 💬 Career AI Chat
- Always-available career assistant
- Resume tips, interview advice, salary negotiation help

---

## 📦 Installation

### Prerequisites
- Node.js v18+
- Anthropic API Key (get one at https://console.anthropic.com)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Create environment file
cp .env.example .env

# 3. Add your Anthropic API key to .env
# Edit .env and set: ANTHROPIC_API_KEY=your_key_here

# 4. Start the server
npm start

# 5. Open in browser
# http://localhost:3000
```

### Development Mode (auto-restart)
```bash
npm run dev
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express.js |
| AI | Anthropic Claude (claude-sonnet-4-20250514) |
| PDF Parsing | pdf-parse |
| PDF Export | Browser Print API |
| Voice | Web Speech API (SpeechRecognition + SpeechSynthesis) |
| Video | MediaDevices API (getUserMedia) |

---

## 📁 Project Structure

```
ai-resume-builder/
├── server.js           # Express backend with all API routes
├── package.json
├── .env.example        # Environment template
├── .env                # Your actual env (not committed)
└── public/
    ├── index.html      # Single-page app HTML
    ├── styles.css      # Complete CSS (dark professional theme)
    └── app.js          # All frontend JavaScript
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/analyze-resume` | ATS analysis (accepts file upload or text) |
| POST | `/api/generate-resume` | AI content generation for resume sections |
| POST | `/api/interview/start` | Initialize interview session |
| POST | `/api/interview/respond` | Submit answer, get AI feedback |
| POST | `/api/chat` | Career assistant chat |

---

## 🌐 Browser Compatibility

- Chrome / Edge: Full support (best speech recognition)
- Firefox: No speech recognition (typing mode fallback)
- Safari: Limited speech support

---

## 💡 Tips

- For best ATS analysis, paste the **job description** along with your resume
- Use Chrome for the best interview experience (speech recognition support)
- The interview AI will speak questions aloud — use headphones to avoid echo
- The resume preview updates in real-time as you type
