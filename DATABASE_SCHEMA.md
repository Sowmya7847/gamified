# Database Schema - NCERT LMS

All data is stored in **Firebase Firestore** using document-based collections.

---

## Collection: `users`

```json
{
  "uid": "string",             // Firebase Auth UID (document ID)
  "fullName": "string",
  "email": "string",
  "role": "student|teacher|admin",
  "status": "active|pending|suspended|rejected|inactive",
  "institutionName": "string",
  "classId": "string|null",    // For students
  "profileImage": "string|null",
  "isVerified": "boolean",
  "lastLogin": "timestamp",
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

---

## Collection: `classes`

```json
{
  "id": "string",              // e.g. "class-10"
  "name": "10",                // Display name
  "order": 10,
  "createdAt": "timestamp"
}
```

---

## Collection: `subjects`

```json
{
  "id": "string",
  "name": "Physics",
  "classId": "class-11",
  "order": 1,
  "createdAt": "timestamp"
}
```

---

## Collection: `chapters`

```json
{
  "id": "string",
  "title": "Electric Charges and Fields",
  "subjectId": "string",
  "classId": "string",
  "order": 1,
  "createdAt": "timestamp"
}
```

---

## Collection: `topics`

```json
{
  "id": "string",
  "title": "Coulomb's Law",
  "chapterId": "string",
  "subjectId": "string",
  "classId": "string",
  "order": 1,
  "createdAt": "timestamp"
}
```

---

## Collection: `courses`

```json
{
  "id": "string",
  "title": "string",
  "description": "string",
  "classId": "string",
  "subjectId": "string",
  "createdBy": "uid",
  "status": "draft|published|archived",
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

---

## Collection: `courseMaterials`

```json
{
  "id": "string",
  "courseId": "string",
  "title": "string",
  "type": "video|pdf|docx|ppt|image|link",
  "url": "string",             // Firebase Storage URL or YouTube/Drive URL
  "fileName": "string|null",
  "createdBy": "uid",
  "createdAt": "timestamp"
}
```

---

## Collection: `tests`

```json
{
  "id": "string",
  "title": "string",
  "description": "string",
  "subject": "string",
  "classId": "string",
  "createdBy": "uid",
  "duration": "number",        // Minutes
  "status": "draft|published|archived",
  "negativeMarking": "boolean",
  "questionCount": "number",
  "createdAt": "timestamp"
}
```

---

## Collection: `questions`

```json
{
  "questionId": "string",
  "text": "string",
  "type": "mcq|multiple|true_false|fill_in_blank|numerical|subjective",
  "options": ["array"],
  "correctAnswer": "string|array",
  "marks": "number",
  "negativeMarks": "number",
  "explanation": "string",
  "subject": "string",
  "difficulty": "easy|medium|hard",
  "createdBy": "uid",
  "createdAt": "timestamp"
}
```

---

## Collection: `testQuestions`

```json
{
  "testQuestionId": "string",
  "testId": "string",
  "questionId": "string",
  "order": "number"
}
```

---

## Collection: `results`

```json
{
  "id": "string",
  "testId": "string",
  "studentId": "uid",
  "score": "number",
  "totalMarks": "number",
  "percentage": "number",
  "correctCount": "number",
  "wrongCount": "number",
  "skippedCount": "number",
  "answers": {},               // Map of questionId → student answer
  "timeTaken": "number",       // Seconds
  "submittedAt": "timestamp"
}
```

---

## Collection: `assignments`

```json
{
  "id": "string",
  "title": "string",
  "description": "string",
  "courseId": "string|null",
  "classId": "string|null",
  "createdBy": "uid",
  "dueDate": "timestamp",
  "maxMarks": "number",
  "allowLateSubmission": "boolean",
  "attachmentUrl": "string|null",
  "attachmentName": "string|null",
  "status": "published|draft|closed",
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

---

## Collection: `submissions`

```json
{
  "id": "string",
  "assignmentId": "string",
  "studentId": "uid",
  "studentName": "string",
  "note": "string",
  "fileUrl": "string|null",
  "fileName": "string|null",
  "isLate": "boolean",
  "status": "pending|graded",
  "marks": "number|null",
  "feedback": "string|null",
  "gradedBy": "uid|null",
  "gradedAt": "timestamp|null",
  "submittedAt": "timestamp"
}
```

---

## Collection: `liveClasses`

```json
{
  "id": "string",
  "title": "string",
  "description": "string",
  "platform": "jitsi|google-meet|zoom|other",
  "meetingLink": "string",
  "classId": "string|null",
  "createdBy": "uid",
  "teacherName": "string",
  "scheduledAt": "timestamp",
  "duration": "number",        // Minutes
  "attendance": ["uid"],       // Array of student UIDs who marked attendance
  "status": "scheduled|completed|cancelled",
  "createdAt": "timestamp"
}
```

---

## Collection: `notifications`

```json
{
  "id": "string",
  "userId": "uid|null",        // null if broadcast
  "broadcast": "boolean",
  "title": "string",
  "message": "string",
  "type": "assignment|test|live_class|announcement|grade|system|teacher_approval",
  "link": "string|null",
  "read": "boolean",
  "createdAt": "timestamp"
}
```

---

## Collection: `certificates`

```json
{
  "id": "string",
  "userId": "uid",
  "userName": "string",
  "type": "quiz_completion|course_completion|achievement|event",
  "title": "string",
  "description": "string",
  "issuedBy": "uid",
  "issuedAt": "timestamp",
  "qrCodeUrl": "string",
  "pdfUrl": "string|null",
  "status": "active|revoked"
}
```

---

## Collection: `forums` (Discussion Board)

```json
{
  "id": "string",
  "title": "string",
  "content": "string",
  "category": "physics|chemistry|mathematics|biology|english|...",
  "authorId": "uid",
  "authorName": "string",
  "authorRole": "student|teacher",
  "likes": ["uid"],
  "bookmarks": ["uid"],
  "commentCount": "number",
  "attachmentUrl": "string|null",
  "isAnswered": "boolean",
  "createdAt": "timestamp"
}
```

---

## Collection: `generatedLessons`

```json
{
  "id": "string",
  "topic": "string",
  "tool": "lessonPlan|notes|mcqs|questionPaper|...",
  "content": "string",         // Raw Markdown
  "createdBy": "uid",
  "createdAt": "timestamp"
}
```

---

## Collection: `aiUsageLogs`

```json
{
  "id": "string",
  "userId": "uid",
  "tool": "string",
  "tokensUsed": "number",
  "responseTimeMs": "number",
  "error": "string|null",
  "createdAt": "timestamp"
}
```
