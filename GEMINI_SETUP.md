# Google Gemini AI Setup Guide

## Overview

The NCERT LMS uses **Google Gemini** (`gemini-1.5-flash` or `gemini-pro`) for:
- AI Tutor chat for students
- Curriculum generation tools for teachers
- Test question generation
- Study planners, revision notes, mind maps

---

## Step 1: Get a Gemini API Key

1. Visit [Google AI Studio](https://aistudio.google.com/)
2. Sign in with your Google account
3. Click **"Get API Key"** → **"Create API key in new project"**
4. Copy your API key

---

## Step 2: Add Key to `.env`

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

---

## Step 3: Verify Integration

The AI service is implemented in [`services/aiService.js`](services/aiService.js).

It supports:
- Retry logic on API errors
- System instruction injection for academic context
- Markdown response formatting

---

## Available AI Tools

| Tool | Description | Prompt |
|------|-------------|--------|
| `lessonPlan` | NCERT Lesson Plan | Bloom's taxonomy + objectives |
| `notes` | Study Notes | Core concepts + equations |
| `mcqs` | MCQ Questions | 5 questions with answers |
| `questionPaper` | Exam Paper | Section A/B/C format |
| `assignments` | Assignments | 5 analytical questions |
| `flashcards` | Term Flashcards | 10 definitions |
| `studyPlanner` | 7-day Plan | Structured study schedule |
| `mindMap` | Mind Map | Text tree structure |
| `revisionNotes` | Revision Cards | Bulleted summary |
| `summaries` | Chapter Summary | 300-word summary |
| `bloomTaxonomy` | Bloom's Questions | 6-level taxonomy |
| `hots` | HOTS Questions | Higher order thinking |
| `ncertQuestions` | NCERT Textbook Questions | Back exercise format |

---

## Error Handling

If Gemini API fails:
- An error message is shown to the user
- The error is logged to the server console
- No hardcoded fallbacks are used (per project requirements)

---

## Rate Limits

Google AI Studio (free tier): ~15 requests/minute
For production, upgrade to **Gemini Pro** paid tier.

---

## Security

- The API key is stored only in `.env` (server-side)
- Never exposed to the client browser
- All AI requests go through the Express backend
