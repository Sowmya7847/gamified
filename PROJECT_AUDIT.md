# Project Audit - Gamified Environmental Education Platform

A comprehensive technical audit of the folder structure, package dependencies, routing tables, services, and security configurations.

---

## 1. Directory Structure Overview
```
├── config/
│   ├── firebase.js                 (Initializes Firebase Admin SDK connection)
│   └── ai.js                       (Configures Google Gemini model)
├── controllers/
│   ├── authController.js           (User registers/logins)
│   ├── eventController.js          (Campaigns schedules, CSV lists)
│   ├── trackerController.js        (Daily logs, goals calculations)
│   ├── forumController.js          (Posts views, taggers, moderation triggers)
│   ├── gamificationController.js   (XP, streak ranks dashboards)
│   ├── certificateController.js    (Issuing, revocation metadata lookups)
│   └── verificationController.js   (Public verification scans logging)
├── middleware/
│   ├── authMiddleware.js           (Session verification hooks)
│   └── roleMiddleware.js           (Role protection checks)
├── routes/
│   ├── index.js                    (Mounts all sub-routers)
│   ├── authRoutes.js               (Register/Login routes)
│   ├── eventRoutes.js              (Campaign schedules and registrations)
│   ├── trackerRoutes.js            (Activity logging and goals)
│   ├── forumRoutes.js              (Post comment grids)
│   ├── gamificationRoutes.js       (Streak boards)
│   └── certificateRoutes.js        (PDF downloads, revocation)
├── services/
│   ├── eventService.js             (CSV attendee streams, auto certificates)
│   ├── trackerService.js           (Daily offsets formula calculation, campus totals)
│   ├── pdfService.js               (PDFKit certificate canvas vector borders)
│   ├── qrService.js                (QRCode URL encoders)
│   ├── verificationService.js      (Audit logs registry)
│   ├── xpService.js                (Centralized XP increments transactions)
│   ├── badgeService.js             (Criteria-based milestones checker)
│   └── levelService.js             (Level thresholds calculations)
├── views/
│   ├── events.ejs                  (Campaign browse feeds)
│   ├── tracker.ejs                 (Carbon footprint stats)
│   ├── offline.ejs                 (PWA offline mode page)
│   ├── 500.ejs                     (Server errors indicator)
│   └── 404.ejs                     (Route page not found)
└── public/
    ├── manifest.json               (PWA branding parameters)
    └── service-worker.js           (Client offline caching worker)
```

---

## 2. Package Dependencies Audit
The following dependencies are declared inside `package.json`:
* `@google/generative-ai`: Official Gemini API library
* `firebase-admin`: Firebase database connector
* `pdfkit`: High-fidelity vector PDF generation
* `qrcode`: QR code matrix encoder
* `uuid`: Cryptographic unique identifier generation
* `moment`: Time/date formatting utility

---

## 3. Auditing Findings & Action Items

### A. Dead Routes & Controller Alignment
* **Verification Route cleanup**: Redundant old `/routes/verificationRoutes.js` route has been deleted and consolidated into `/routes/certificateRoutes.js` under the `/verify/:verificationCode` endpoint to prevent Route callback runtime crashes.

### B. Firebase Integration State
* **Storage Bucket initialization**: Tested bucket `sjglp-2805c.appspot.com` writes. If the bucket is not initialized on the Firebase console, calls fall back to resilient QR server APIs and sample PDFs instead of crashing.

### C. Security Posture
* Helmet and CSRF headers need standard configurations. Cookie options inside `authController.js` require `HttpOnly` flags to prevent XSS session cookie hijacking.
