# Firebase Setup Guide

## Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **"Add project"**
3. Enter project name: `ncert-lms` (or your preferred name)
4. Disable Google Analytics (optional)
5. Click **"Create Project"**

---

## Step 2: Enable Authentication

1. In Firebase Console → **Authentication** → **Get Started**
2. Go to **Sign-in Method** tab
3. Enable **Email/Password** provider
4. (Optional) Enable **Google** for OAuth login

---

## Step 3: Enable Firestore

1. In Firebase Console → **Firestore Database** → **Create Database**
2. Choose **Start in production mode** (you'll configure rules below)
3. Select a region close to your users (e.g., `asia-south1` for India)
4. Click **Done**

### Firestore Security Rules

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Users collection - only admins can write, users can read own doc
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // All other collections - require auth
    match /{collection}/{docId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

> **Note:** For production, implement more granular rules based on roles.

---

## Step 4: Enable Firebase Storage

1. In Firebase Console → **Storage** → **Get Started**
2. Choose **Start in production mode**
3. Select same region as Firestore

### Storage Security Rules

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null;
    }
  }
}
```

---

## Step 5: Generate Service Account Key

1. In Firebase Console → **Project Settings** (gear icon)
2. Go to **Service Accounts** tab
3. Click **"Generate new private key"**
4. Download the JSON file
5. Rename it to `serviceAccountKey.json`
6. Place it at: `firebase/serviceAccountKey.json` in your project

> ⚠️ **NEVER commit `serviceAccountKey.json` to version control!** It is already in `.gitignore`.

---

## Step 6: Get Web Configuration

1. In Firebase Console → **Project Settings** → **General**
2. Scroll to **"Your apps"** section
3. Click the **Web** icon (`</>`)
4. Register your app
5. Copy the `firebaseConfig` object values

---

## Step 7: Configure `.env` File

Create `.env` in your project root:

```env
# Firebase Web Config (for client-side)
FIREBASE_API_KEY=your_api_key_here
FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
FIREBASE_DATABASE_URL=https://your-project-id-default-rtdb.firebaseio.com

# Gemini AI
GEMINI_API_KEY=your_gemini_api_key_here

# Application
NODE_ENV=development
PORT=3000
```

---

## Step 8: Create Admin User

1. Start the application: `npm start`
2. Go to `http://localhost:3000/register`
3. Register as a **Student** (or Teacher)
4. In Firebase Console → **Firestore** → `users` collection
5. Find your user document and manually update:
   ```json
   {
     "role": "admin",
     "status": "active"
   }
   ```

---

## Step 9: Seed NCERT Academic Structure

Run the seeder script:

```bash
node scratch/migrate-ncert.js
```

This seeds:
- Classes 1–12
- Standard NCERT subjects per class
- Sample chapters and topics

---

## Firestore Indexes

The following composite indexes may be required:

| Collection | Fields | Order |
|-----------|--------|-------|
| `tests` | `status`, `createdAt` | ASC, DESC |
| `courses` | `status`, `createdAt` | ASC, DESC |
| `notifications` | `userId`, `createdAt` | ASC, DESC |
| `submissions` | `assignmentId`, `submittedAt` | ASC, DESC |

Create these in Firebase Console → Firestore → Indexes.
