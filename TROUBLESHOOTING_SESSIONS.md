# Session Loading Troubleshooting Guide

## Problem: Sessions Not Loading After Firebase Hosting

If you're experiencing issues where saved sessions don't appear or don't load in your Firebase-hosted app, follow these debugging steps.

### Quick Diagnostic Checklist

- [ ] Firebase Firestore is properly initialized
- [ ] Firestore rules allow read/write access
- [ ] Browser console shows no errors
- [ ] Sessions collection exists in Firestore
- [ ] Session data is actually being saved

### Step 1: Check Browser Console for Errors

1. Open your app in a browser
2. Press **F12** to open Developer Tools
3. Go to the **Console** tab
4. Look for any error messages, especially:
   - `Firebase Firestore not available`
   - `Permission denied` errors
   - Network errors

### Step 2: Verify Firebase Initialization

Check that Firebase is properly loaded by running this in the browser console:

```javascript
console.log('Firebase DB:', window.db);
console.log('Has Firestore:', typeof window.db !== 'undefined');
```

**Expected output**: Should show the Firestore database object, not `undefined`

If you see `undefined`, the firebase.js module didn't initialize properly:
- Check that `frontend/src/firebase.js` exists and has correct config
- Check that `App.js` imports firebase with: `import './firebase';`

### Step 3: Check Firestore Rules

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **try1-7d848**
3. Go to **Firestore Database** > **Rules**
4. Verify you have rules allowing read/write to sessions collection:

```firestore
match /sessions/{sessionId} {
  allow read, write: if true;
}

match /users/{userId} {
  allow read, write: if true;
}
```

⚠️ **Warning**: `if true` is open access. For production, use proper authentication.

### Step 4: Check if Sessions are Actually Being Saved

1. In your app, enter a session name and click **Save**
2. Check the browser console - you should see logs like:
   ```
   🔄 Saving session: MySession
   ✅ Firebase Firestore is available
   ✅ Session successfully saved to Firestore: sessions/MySession
   ```
3. Go to Firebase Console > Firestore Database > Collections
4. Click on **sessions** collection
5. You should see a document with your session name

**If no sessions appear in Firestore:**
- Check Firestore rules (Step 3)
- Check browser console for permission errors
- Try saving a session and watch the console logs

### Step 5: Test Session Loading

1. Refresh the page
2. The **Saved Sessions** dropdown should show your saved sessions
3. Click the dropdown - you should see the session you saved
4. Select it and click **Load Session**
5. Check console for logs like:
   ```
   🔄 Loading session: MySession
   ✅ Firebase Firestore is available
   ✅ Session loaded from Firestore: {data object}
   ```

### Step 6: Manual Firestore Query Test

In the browser console, try fetching sessions manually:

```javascript
// Test if we can read from Firestore
const { collection, getDocs } = await import('firebase/firestore');
const sessionsRef = collection(window.db, 'sessions');
const snapshot = await getDocs(sessionsRef);
console.log('Sessions found:', snapshot.docs.map(d => d.id));
```

**If you get a permission error here**, update Firestore rules to allow read access.

### Common Issues and Solutions

#### Issue 1: "Firebase Firestore not available (window.db is undefined)"

**Cause**: Firebase initialization failed

**Solution**:
- Check that `frontend/src/firebase.js` has the correct Firebase config
- Verify API key is valid and enabled for Firestore
- Check that the app imports firebase before using sessionService

#### Issue 2: "Permission denied" when saving/loading

**Cause**: Firestore rules don't allow the operation

**Solution**:
- Update Firestore rules to allow read/write (see Step 3)
- If using authentication, ensure rules check proper auth state

#### Issue 3: Sessions appear in console logs but not in dropdown

**Cause**: `getAllSessions()` not updating the UI

**Solution**:
- Check browser console for errors in `getAllSessions()`
- Verify sessions list dropdown is properly bound
- Try refreshing the page

#### Issue 4: Sessions saved but data doesn't load

**Cause**: Data structure mismatch between save and load

**Solution**:
- This should be fixed in the latest code
- If still having issues, check that loaded projects have correct structure:
  ```javascript
  { id, name, assigned, start, end, status, percent, subActivities, documents }
  ```

### Step 7: Enable Detailed Logging

The sessionService has built-in logging. To see more details:

1. Open browser console
2. Look for logs starting with:
   - `🔄 Saving session:`
   - `🔄 Loading session:`
   - `🔄 Fetching all sessions:`

These logs show exactly what's happening at each step.

### Getting Help

If you're still having issues, provide this information:

1. **Browser console output** (screenshots of any errors)
2. **Firestore rules** (from Firebase Console)
3. **Firestore collections** (show which collections exist)
4. **Session save logs** (from browser console when saving)
5. **Session load logs** (from browser console when loading)

### Related Files

- Session logic: `frontend/src/services/sessionService.js`
- App integration: `frontend/src/App.js` (handleSaveSession, handleLoadSession)
- Firebase config: `frontend/src/firebase.js`
- Firestore rules: `firestore.rules`

