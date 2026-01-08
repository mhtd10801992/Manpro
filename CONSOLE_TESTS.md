# Quick Browser Console Tests

Use these commands in your browser's Developer Tools Console to test session functionality.

## Test 1: Check Firebase Connection

```javascript
// Should show the Firestore database object
console.log('Firebase DB:', window.db);

// Should return true
console.log('Firestore available:', typeof window.db !== 'undefined');
```

## Test 2: List All Saved Sessions

```javascript
// From Firestore
const { collection, getDocs } = await import('firebase/firestore');
const sessionsRef = collection(window.db, 'sessions');
const snapshot = await getDocs(sessionsRef);
console.log('Sessions in Firestore:', snapshot.docs.map(d => ({ id: d.id, data: d.data() })));
```

## Test 3: Manually Save a Test Session

```javascript
// Create a test session
const { doc, setDoc } = await import('firebase/firestore');
const testData = {
  projects: [
    { id: 1, name: 'Test Project', assigned: 'User1', start: '2024-01-01', end: '2024-12-31', status: 'Active', percent: 50 }
  ],
  timestamp: Date.now()
};

const sessionRef = doc(window.db, 'sessions', 'TestSession');
await setDoc(sessionRef, { ...testData, timestamp: Date.now(), type: 'session' });
console.log('Test session saved');
```

## Test 4: Manually Load a Test Session

```javascript
// Load the test session
const { doc, getDoc } = await import('firebase/firestore');
const sessionRef = doc(window.db, 'sessions', 'TestSession');
const docSnap = await getDoc(sessionRef);
if (docSnap.exists()) {
  const { timestamp, type, ...sessionData } = docSnap.data();
  console.log('Loaded session data:', sessionData);
} else {
  console.log('Session not found');
}
```

## Test 5: Check localStorage Fallback

```javascript
// See what's stored in localStorage
const cloudSessions = JSON.parse(localStorage.getItem('cloudSessions') || '{}');
console.log('localStorage sessions:', cloudSessions);

// Manually store a session in localStorage
localStorage.setItem('cloudSessions', JSON.stringify({
  'LocalTest': {
    projects: [{ id: 1, name: 'Local Project' }],
    timestamp: Date.now()
  }
}));
console.log('Stored in localStorage');
```

## Test 6: Monitor Session Service Logs

Open browser DevTools Console and filter for these log prefixes:
- `🔄` - Async operations (save, load, fetch)
- `✅` - Successful operations
- `⚠️` - Warnings (session not found)
- `❌` - Errors (permission denied, etc.)

## Test 7: Check Auto-save

1. In the app, load a session
2. In browser console, run:
```javascript
// Watch for auto-save logs
const originalLog = console.log;
console.log = function(...args) {
  if (String(args[0]).includes('Auto-saved')) {
    console.warn('AUTO-SAVE TRIGGERED:', ...args);
  }
  originalLog.apply(console, args);
};
```
3. Change something in the app
4. Wait 1 second
5. You should see the "AUTO-SAVE TRIGGERED" message

## Test 8: Firestore Security Rules Check

```javascript
// Test if you can read
const { collection, getDocs } = await import('firebase/firestore');
try {
  const snapshot = await getDocs(collection(window.db, 'sessions'));
  console.log('✓ Read permission granted');
} catch (error) {
  console.error('✗ Read permission denied:', error.message);
}

// Test if you can write
const { doc, setDoc } = await import('firebase/firestore');
try {
  await setDoc(doc(window.db, 'sessions', 'PermissionTest'), { test: true });
  console.log('✓ Write permission granted');
} catch (error) {
  console.error('✗ Write permission denied:', error.message);
}
```

## Debugging Checklist

Before you report an issue, check these in the console:

- [ ] `window.db` is defined and is a Firestore instance
- [ ] You can run `getDocs(collection(window.db, 'sessions'))` without permission errors
- [ ] When you save a session, console shows `✅ Session successfully saved to Firestore`
- [ ] In Firestore Console, the `sessions` collection shows your saved sessions
- [ ] When you load a session, console shows `✅ Session loaded from Firestore`
- [ ] The loaded session data includes the `projects` property

## Common Error Messages

| Error | Cause | Solution |
|-------|-------|----------|
| `Permission denied` | Firestore rules too restrictive | Update rules to allow read/write |
| `Session not found in Firestore` | Session doesn't exist yet | Save a session first |
| `Firebase Firestore not available` | firebase.js didn't initialize | Check firebase config is correct |
| `Undefined is not an object` | Accessing properties on null/undefined | Check that loadSession returns data with projects property |

