# Project Structure

```
ncert-lms/
├── app.js                          # Express application entry point
├── package.json                    # Dependencies and scripts
├── .env                            # Environment variables (not committed)
├── .env.example                    # Environment variables template
├── .gitignore
│
├── firebase/
│   └── serviceAccountKey.json      # Firebase Admin SDK credentials
│
├── config/
│   └── firebase.js                 # Firebase Admin SDK initialization
│
├── middleware/
│   ├── authMiddleware.js           # Firebase session cookie validation
│   └── roleMiddleware.js           # Role-based access control
│
├── controllers/
│   ├── authController.js           # Registration, login, logout
│   ├── adminController.js          # Admin dashboard, user management
│   ├── studentController.js        # Student dashboard
│   ├── teacherController.js        # Teacher dashboard
│   ├── courseController.js         # Course CRUD, material uploads
│   ├── homeworkController.js       # Assignment creation, submission, grading
│   ├── liveClassController.js      # Live class scheduling, attendance
│   ├── notificationController.js   # In-app notifications, broadcasts
│   ├── searchController.js         # Global search
│   ├── aiController.js             # Gemini AI tools, test generator
│   ├── forumController.js          # Academic discussion board
│   ├── teacherTestController.js    # Test creation, question bank
│   ├── studentTestController.js    # Test taking, submission
│   ├── resultController.js         # Test grading, result generation
│   ├── certificateController.js    # Certificate PDF generation, verification
│   ├── analyticsController.js      # Analytics dashboards
│   ├── profileController.js        # User profile management
│   └── ...
│
├── routes/
│   ├── index.js                    # Main router, mounts all sub-routers
│   ├── authRoutes.js               # /login, /register, /logout
│   ├── adminRoutes.js              # /admin/*
│   ├── studentRoutes.js            # /student/dashboard
│   ├── teacherRoutes.js            # /teacher/dashboard
│   ├── courseRoutes.js             # /courses/*
│   ├── homeworkRoutes.js           # /homework/*
│   ├── liveClassRoutes.js          # /live-classes/*
│   ├── notificationRoutes.js       # /notifications/*
│   ├── searchRoutes.js             # /search
│   ├── testRoutes.js               # /tests (general)
│   ├── teacherTestRoutes.js        # /teacher/test/*
│   ├── studentTestRoutes.js        # /student/test/*
│   ├── certificateRoutes.js        # /certificates/*
│   ├── forumRoutes.js              # /forum/*
│   ├── aiRoutes.js                 # /ai/*
│   ├── gamificationRoutes.js       # /leaderboard, /badges, etc.
│   └── ...
│
├── services/
│   ├── aiService.js                # Gemini API wrapper
│   ├── courseService.js            # Course Firestore operations
│   ├── homeworkService.js          # Assignment/submission Firestore ops
│   ├── notificationService.js      # Notification creation/retrieval
│   ├── certificateService.js       # Certificate generation
│   ├── forumService.js             # Forum CRUD
│   ├── testGeneratorService.js     # AI test question generation
│   ├── pdfService.js               # PDF generation utilities
│   ├── qrService.js                # QR code generation
│   ├── markdownService.js          # Markdown-to-HTML rendering
│   └── ...
│
├── utils/
│   ├── firebaseHelpers.js          # Firestore user helpers
│   ├── testHelpers.js              # Test evaluation logic
│   ├── quizHelpers.js              # Compatibility shim → testHelpers.js
│   └── storageHelpers.js           # Firebase Storage upload helpers
│
├── views/
│   ├── partials/
│   │   ├── header.ejs              # HTML head, CDN links, dark mode init
│   │   ├── footer.ejs              # Bootstrap JS, footer links
│   │   ├── navbar.ejs              # Top navigation with search + dark mode
│   │   ├── student-sidebar.ejs     # Student navigation sidebar
│   │   ├── teacher-sidebar.ejs     # Teacher navigation sidebar
│   │   └── admin-sidebar.ejs       # Admin navigation sidebar
│   │
│   ├── admin/
│   │   ├── dashboard.ejs           # Admin dashboard with stats
│   │   ├── users-list.ejs          # User management table
│   │   ├── ai-dashboard.ejs        # AI usage audit
│   │   └── ...
│   │
│   ├── student/
│   │   ├── dashboard.ejs           # Student home dashboard
│   │   ├── ai-chat.ejs             # AI tutor chat
│   │   └── ...
│   │
│   ├── teacher/
│   │   ├── dashboard.ejs           # Teacher home dashboard
│   │   ├── lesson-generator.ejs    # AI curriculum generator
│   │   ├── create-test.ejs         # Test creation form
│   │   └── ...
│   │
│   ├── courses/
│   │   ├── list.ejs                # Course listing
│   │   ├── create.ejs              # Course creation
│   │   └── details.ejs             # Course details + materials
│   │
│   ├── homework/
│   │   ├── manage.ejs              # Teacher: manage assignments
│   │   ├── create.ejs              # Teacher: create assignment
│   │   ├── submissions.ejs         # Teacher: view/grade submissions
│   │   ├── student-list.ejs        # Student: my assignments
│   │   └── submit.ejs              # Student: submit assignment
│   │
│   ├── live-classes/
│   │   ├── list.ejs                # Upcoming + past sessions
│   │   ├── create.ejs              # Schedule live class
│   │   └── details.ejs             # Session details + attendance
│   │
│   ├── notifications/
│   │   ├── list.ejs                # User notification inbox
│   │   └── admin.ejs               # Admin broadcast announcements
│   │
│   ├── forum/
│   │   └── ...
│   │
│   ├── login.ejs                   # Login page
│   ├── register.ejs                # Registration with role select
│   ├── whiteboard.ejs              # Interactive canvas whiteboard
│   ├── search.ejs                  # Global search results
│   ├── leaderboard.ejs             # Platform leaderboard
│   ├── 404.ejs                     # Not Found error page
│   └── 500.ejs                     # Server Error page
│
├── public/
│   ├── css/
│   │   └── style.css               # Custom styles (blue LMS theme + dark mode)
│   ├── js/
│   │   └── main.js                 # Client-side JavaScript
│   ├── favicon.ico
│   └── manifest.json
│
└── scratch/                        # Temporary migration scripts (not for production)
    ├── migrate-ncert.js
    └── ...
```
