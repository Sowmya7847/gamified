# AI-Powered NCERT Learning Management System (LMS)
## Complete Project Documentation

---

## Overview

The **AI-Powered NCERT LMS** is a full-stack web application for delivering NCERT-aligned academic content to students across Classes 1–12. It provides interactive live classes, AI-powered tutoring via Google Gemini, mock tests, homework management, and a comprehensive admin panel.

**Target Users:**
- Students (Classes 1–12)
- Teachers / Educators
- Platform Administrators

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend | EJS (Embedded JavaScript), Bootstrap 5.3 |
| Backend | Node.js, Express.js |
| Database | Firebase Firestore |
| Authentication | Firebase Authentication |
| Storage | Firebase Storage |
| AI | Google Gemini API (`@google/generative-ai`) |
| Charts | Chart.js 4.4 |
| PDF | PDFKit |
| QR Codes | qrcode |
| Fonts | Google Fonts (Outfit) |

---

## Implemented Modules

### 1. Authentication & Authorization
- Student and Teacher registration with role selection
- Teacher registration defaults to `pending` status
- Admin approval workflow for teachers
- Firebase session cookie authentication (5-day sessions)
- Role-based access control middleware
- Teacher status checks (pending/suspended/rejected blocked)
- Admin can approve, reject, suspend, or activate teachers

### 2. NCERT Academic Structure
- Classes 1–12 seeded in Firestore
- Subjects: Mathematics, Science, Physics, Chemistry, Biology, English, Social Science, History, Geography, Political Science, Economics, Computer Science, Hindi, Sanskrit
- Chapters and Topics with class/subject hierarchical relationships

### 3. Course Management
- Teachers can create, edit, publish, and delete courses
- Supports video (MP4), PDF, DOCX, PPT, images, and assignments
- YouTube and Google Drive link embedding
- Firebase Storage integration for file uploads
- Students can browse and view published courses

### 4. Video Player, Whiteboard & Live Classes
- Browser-based Canvas whiteboard with pen, marker, shapes, text, undo/redo, and PNG export
- Live class scheduling with Jitsi Meet (auto-generated rooms), Google Meet, and Zoom
- Attendance tracking per session
- Upcoming and past session history
- Student can join by clicking the meeting link

### 5. Tests & Homework
- Full test module with MCQ, Multiple Select, True/False, Fill-in-Blank, Numerical, Subjective question types
- Negative marking support
- Timer with auto-save and resume
- Question Bank for reusable questions
- Homework assignments: create, set due date, attach files
- Student submission with note + file upload
- Teacher grading with marks and feedback
- Late submission flagging

### 6. Academic Discussion Board
- Forum organized by academic categories (Physics, Chemistry, Maths, etc.)
- Post creation, likes, comments, bookmarks
- File attachments on posts
- Teacher-verified answers highlighted
- Admin moderation tools

### 7. Google Gemini AI Tools
- Student AI Tutor (ask doubts, get explanations)
- Teacher AI Curriculum Generator supporting:
  - Lesson Plans
  - Study Notes
  - MCQ Generation
  - Question Papers
  - Assignments
  - Flashcards
  - Mind Maps
  - Revision Notes
  - Chapter Summaries
  - Study Planners
  - Bloom's Taxonomy questions
  - HOTS questions
  - NCERT-style textbook questions
- All responses dynamically generated via Gemini API (no hardcoded outputs)
- Error handling and retry logic

### 8. Dashboards & Analytics
- **Student Dashboard:** enrolled courses, test results, pending homework, live classes
- **Teacher Dashboard:** courses created, tests, pending submissions, upcoming live classes
- **Admin Dashboard:** platform-wide stats (students, teachers, courses, tests, pending approvals)
- Chart.js integration for visual analytics

### 9. Notifications & Certificates
- In-app notification system for all users
- Broadcast announcements from admin
- Notification types: assignment, test, live class, grade, teacher approval, system
- Certificate PDF generation with QR codes
- Public certificate verification page
- Admin certificate revocation

### 10. Global Search
- Search across courses, tests, users (teachers/students), assignments, and discussions
- Real-time Firestore queries
- Clean results page organized by category

---

## Environment Variables

See `FIREBASE_SETUP.md` and `GEMINI_SETUP.md` for full configuration instructions.

| Variable | Description |
|----------|-------------|
| `FIREBASE_API_KEY` | Firebase Web API Key |
| `FIREBASE_AUTH_DOMAIN` | Firebase Auth Domain |
| `FIREBASE_PROJECT_ID` | Firebase Project ID |
| `FIREBASE_STORAGE_BUCKET` | Firebase Storage Bucket |
| `GEMINI_API_KEY` | Google Gemini API Key |
| `NODE_ENV` | `development` or `production` |
| `PORT` | Server port (default: 3000) |

---

## Running the Application

```bash
# Install dependencies
npm install

# Start the server
npm start

# Development mode (with auto-reload)
npm run dev
```

Access at: `http://localhost:3000`
