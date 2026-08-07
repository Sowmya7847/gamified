# Gamified Environmental Education Platform for Schools and Colleges

A modern, responsive, and gamified web application designed to educate and engage students and educators in environmental sustainability.

## Tech Stack (Phase 1)
- **Frontend**: HTML5, CSS3, JavaScript, EJS (Embedded JavaScript templates), Bootstrap 5, Bootstrap Icons
- **Backend**: Node.js, Express.js
- **Database / Services** *(Planned for Phase 2)*: Firebase Firestore, Firebase Authentication, Firebase Storage, Chart.js

---

## Folder Structure
```text
project/
│── app.js
│── package.json
│── .env
│── .env.example
│── .gitignore
│── README.md
│
├── config/
├── controllers/
│   ├── homeController.js
│   ├── studentController.js
│   ├── teacherController.js
│   └── adminController.js
│
├── middleware/
├── routes/
│   ├── index.js
│   ├── homeRoutes.js
│   ├── studentRoutes.js
│   ├── teacherRoutes.js
│   └── adminRoutes.js
│
├── services/
│
├── views/
│   ├── partials/
│   │   ├── header.ejs
│   │   ├── navbar.ejs
│   │   └── footer.ejs
│   │
│   ├── home.ejs
│   ├── login.ejs
│   ├── register.ejs
│   ├── 404.ejs
│   │
│   ├── student/
│   │   └── dashboard.ejs
│   │
│   ├── teacher/
│   │   └── dashboard.ejs
│   │
│   └── admin/
│       └── dashboard.ejs
│
├── public/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   └── main.js
│   ├── images/
│   ├── icons/
│   ├── fonts/
│   └── favicon.ico
│
└── uploads/
```

---

## Installation & Running

### Prerequisites
- **Node.js** (v14 or higher recommended)

### Steps
1. Navigate to the project root directory.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the application:
   ```bash
   npm start
   ```
   *For development with automatic reloading (requires nodemon globally or locally):*
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to:
   [http://localhost:3000](http://localhost:3000)

---

## Roadmap

### Phase 1 (Completed)
- Clean MVC structure initialization.
- Routing framework setup.
- Basic template design using standard EJS partials.
- Eco-friendly responsive visual theme using Bootstrap 5.
- Coming Soon placeholders for user dashboards (Student, Teacher, Admin).

### Phase 2 (Planned)
- **Firebase Authentication**: User registration and login (email/password, Google auth) with role separation (Student, Teacher, Admin).
- **Firebase Firestore**: Database setup to save eco-points, streak statistics, quiz scores, leaderboards, and system settings.
- **Firebase Storage**: For user profile images and lesson materials.
- **Core Modules**:
  - Interactive lessons and quests.
  - Interactive environmental quizzes.
  - Live Leaderboards for schools and colleges.
  - Interactive charts (using Chart.js) to monitor eco-progress.
