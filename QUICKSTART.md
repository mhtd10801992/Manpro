# 🚀 Quick Start Guide - ManPro Firebase Integration

## ⚡ Steps to Integrate (5 minutes)

### 1️⃣ Add ManPro as a Web App in Firebase Console

```
1. Go to: https://console.firebase.google.com/project/try1-7d848
2. Click Project Settings (gear icon)
3. Scroll to "Your apps" section
4. Click Web icon (</>)
5. App nickname: "ManPro Dashboard"
6. Click "Register app"
7. COPY the firebaseConfig object shown
```

### 2️⃣ Update Firebase Config

Open this file: `frontend/src/firebase.js`

Replace lines 10-15 with YOUR config from Firebase Console:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY_HERE",
  authDomain: "try1-7d848.firebaseapp.com",
  projectId: "try1-7d848",
  storageBucket: "try1-7d848.firebasestorage.app",
  messagingSenderId: "YOUR_SENDER_ID_HERE",
  appId: "YOUR_APP_ID_HERE",
};
```

### 3️⃣ Install & Run

```powershell
cd "c:\Users\rohit\Desktop\New folder (2)\idea_engine\webaii\Manpro\frontend"
npm install
npm start
```

✅ App opens at: http://localhost:3000

### 4️⃣ Enable Firestore (First Time Only)

```
1. In Firebase Console, go to "Firestore Database"
2. Click "Create database"
3. Start in "Test mode" (for development)
4. Select your location (same as existing)
5. Click "Enable"
```

### 5️⃣ Enable Storage (First Time Only)

```
1. In Firebase Console, go to "Storage"
2. Click "Get started"
3. Start in "Test mode"
4. Click "Done"
```

### 6️⃣ Test It!

1. **Add a user** → Check localStorage
2. **Add a project** → See it in tracker
3. **Save session** → Check Firebase Console > Firestore > `manpro_sessions`
4. **Upload image** → Check Firebase Console > Storage > `manpro-images`
5. **Load session** → Verify data loads from Firestore

---

## 🌐 Deploy to Firebase Hosting (Optional)

```powershell
cd "c:\Users\rohit\Desktop\New folder (2)\idea_engine\webaii\Manpro"

# Initialize Firebase Hosting (first time only)
firebase init hosting
# Select: frontend/build as public directory
# Configure as SPA: Yes

# Build and Deploy
.\deploy.ps1
```

Your app will be live at: **https://try1-7d848.web.app**

---

## 🔥 What's Connected Now?

Both AI Workflow Tool and ManPro share:

| Resource           | AI Workflow Tool   | ManPro Dashboard   |
| ------------------ | ------------------ | ------------------ |
| **Firestore**      | `diagrams/`        | `manpro_sessions/` |
| **Storage**        | `diagrams/*.mmd`   | `manpro-images/*`  |
| **Hosting**        | try1-7d848.web.app | (same domain)      |
| **Authentication** | (not yet)          | (not yet)          |

---

## 🐛 Troubleshooting

**Problem**: "Firebase not defined" error  
**Solution**: Make sure you updated `firebase.js` with YOUR actual config

**Problem**: "Permission denied" in Firestore  
**Solution**: Check Firestore rules allow access to `manpro_sessions`

**Problem**: Image upload fails  
**Solution**: Enable Firebase Storage in console

**Problem**: CORS error on image upload  
**Solution**: Run this command:

```powershell
gsutil cors set cors.json gs://try1-7d848.firebasestorage.app
```

---

## 📚 Full Documentation

See [FIREBASE_SETUP.md](FIREBASE_SETUP.md) for:

- Detailed Firebase configuration
- Security rules for production
- Advanced features
- Authentication setup

---

## ✅ Checklist

- [ ] Added ManPro web app in Firebase Console
- [ ] Updated `firebase.js` with real config
- [ ] Installed dependencies (`npm install`)
- [ ] Enabled Firestore Database
- [ ] Enabled Firebase Storage
- [ ] Tested locally (sessions save to Firestore)
- [ ] Deployed to Firebase Hosting

**Next Steps**: Add Firebase Authentication to secure your data! 🔐
