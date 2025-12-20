# Firebase Integration Guide for ManPro

## Step 1: Add Web App to Your Firebase Project

1. **Go to Firebase Console**

   - Navigate to: https://console.firebase.google.com/
   - Select your project: **try1-7d848**

2. **Add a New Web App**

   - Click the **Project Overview** (gear icon) > **Project settings**
   - Scroll down to **Your apps** section
   - Click the **Web** icon (`</>`) to add a new web app
   - Enter app nickname: **ManPro Dashboard**
   - Check "Also set up Firebase Hosting" (optional)
   - Click **Register app**

3. **Copy Configuration**
   - Firebase will show you the configuration object
   - Copy the entire `firebaseConfig` object
   - Keep this tab open - you'll need it in the next step

## Step 2: Update Firebase Configuration

Open `frontend/src/firebase.js` and replace the configuration:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY", // Replace with your actual values
  authDomain: "try1-7d848.firebaseapp.com",
  projectId: "try1-7d848",
  storageBucket: "try1-7d848.firebasestorage.app",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID",
};
```

**Important**: Replace `YOUR_API_KEY`, `YOUR_MESSAGING_SENDER_ID`, and `YOUR_APP_ID` with the actual values from the Firebase Console.

## Step 3: Enable Firestore (if not already enabled)

1. In Firebase Console, go to **Firestore Database**
2. Click **Create database**
3. Choose **Start in production mode** or **Test mode** (for development)
4. Select your Cloud Firestore location (same as your existing setup)
5. Click **Enable**

## Step 4: Set Firestore Security Rules

Go to **Firestore Database** > **Rules** and update:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow read/write to manpro_sessions collection
    match /manpro_sessions/{sessionId} {
      allow read, write: if true; // Change this for production security
    }

    // Keep your existing rules for other collections
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

**For production**, replace `if true` with proper authentication rules like:

```javascript
allow read, write: if request.auth != null;
```

## Step 5: Enable Firebase Storage (for image uploads)

1. In Firebase Console, go to **Storage**
2. Click **Get started**
3. Choose security rules (start in test mode for development)
4. Click **Done**

Update Storage rules for production:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /manpro-images/{imageId} {
      allow read, write: if true; // Change for production
    }
  }
}
```

## Step 6: Install Dependencies

```powershell
cd "c:\Users\rohit\Desktop\New folder (2)\idea_engine\webaii\Manpro\frontend"
npm install firebase
```

## Step 7: Initialize Firebase Hosting (Optional)

If you want to deploy ManPro to Firebase Hosting:

```powershell
cd "c:\Users\rohit\Desktop\New folder (2)\idea_engine\webaii\Manpro"
firebase init hosting
```

When prompted:

- **Public directory**: Enter `frontend/build`
- **Configure as single-page app**: Yes
- **Set up automatic builds with GitHub**: No (or Yes if you want)
- **Overwrite existing files**: No

## Step 8: Test Locally

```powershell
cd frontend
npm start
```

Open http://localhost:3000 and test:

1. Add users
2. Add projects
3. Save a session (this will test Firestore)
4. Load the session
5. Check Firebase Console > Firestore > `manpro_sessions` collection

## Step 9: Build and Deploy

```powershell
# Build the React app
cd frontend
npm run build

# Deploy to Firebase Hosting
cd ..
firebase deploy --only hosting
```

Your ManPro app will be deployed to: **https://try1-7d848.web.app** (or a subdomain)

## Shared Resources

Both your apps (AI Workflow Tool and ManPro) now share:

✅ **Firestore Database**

- AI Workflow: `diagrams/` collection
- ManPro: `manpro_sessions/` collection

✅ **Cloud Storage**

- AI Workflow: `diagrams/*.mmd` files
- ManPro: `manpro-images/*` (for uploaded images)

✅ **Authentication** (if you add it)

- Users can log into both apps with the same credentials

## Troubleshooting

### CORS Issues with Storage

If you encounter CORS errors when uploading images:

```powershell
gsutil cors set cors.json gs://try1-7d848.firebasestorage.app
```

Create `cors.json`:

```json
[
  {
    "origin": ["*"],
    "method": ["GET", "POST", "PUT"],
    "maxAgeSeconds": 3600
  }
]
```

### Firestore Permission Denied

Check your Firestore rules allow access to `manpro_sessions` collection

### Import Errors

If you see "cannot find module 'firebase/firestore'":

```powershell
npm install firebase@latest
```

## Production Checklist

Before deploying to production:

- [ ] Update Firestore rules to require authentication
- [ ] Update Storage rules to require authentication
- [ ] Add Firebase Authentication
- [ ] Set up proper error handling
- [ ] Configure environment variables for API keys
- [ ] Enable Firebase Analytics (optional)
- [ ] Set up monitoring and alerts

## Quick Deploy Script

Create `deploy.ps1` in ManPro folder:

```powershell
# Build and deploy ManPro
Write-Host "Building ManPro..." -ForegroundColor Cyan
cd frontend
npm run build
cd ..

Write-Host "Deploying to Firebase..." -ForegroundColor Cyan
firebase deploy --only hosting

Write-Host "Deployment complete!" -ForegroundColor Green
Write-Host "Visit: https://try1-7d848.web.app" -ForegroundColor Yellow
```

Run with: `.\deploy.ps1`
