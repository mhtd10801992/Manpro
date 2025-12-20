# 🎯 Quick Commands - ManPro Data Storage

## Deploy Everything

```powershell
cd "c:\Users\rohit\Desktop\New folder (2)\idea_engine\webaii\Manpro"
.\deploy.ps1
```

Deploys: Hosting + Firestore Rules + Storage Rules

## Deploy Rules Only

```powershell
# Both rules
firebase deploy --only firestore:rules,storage:rules

# Just Firestore rules
firebase deploy --only firestore:rules

# Just Storage rules
firebase deploy --only storage:rules
```

## View Data

### In Firebase Console

- **Firestore**: https://console.firebase.google.com/project/try1-7d848/firestore
  - Navigate to: `manpro → sessions → data`
- **Storage**: https://console.firebase.google.com/project/try1-7d848/storage
  - Navigate to: `manpro/images/`

### Using gsutil (Cloud Shell)

```bash
# List ManPro storage files
gsutil ls gs://try1-7d848.firebasestorage.app/manpro/

# List images
gsutil ls gs://try1-7d848.firebasestorage.app/manpro/images/

# List AI Workflow diagrams (comparison)
gsutil ls gs://try1-7d848.firebasestorage.app/diagrams/
```

## Data Locations

| Data Type   | Location                           | Example                               |
| ----------- | ---------------------------------- | ------------------------------------- |
| Sessions    | `manpro/sessions/data/{name}`      | `manpro/sessions/data/project-v1`     |
| Images      | `manpro/images/{timestamp}_{file}` | `manpro/images/1734432000000_pic.jpg` |
| AI Diagrams | `diagrams/{id}.mmd`                | `diagrams/workflow-123.mmd`           |

## Test Storage Access

### Test Image Upload

```javascript
// In browser console after opening app
const testUpload = async () => {
  const response = await fetch("https://picsum.photos/200");
  const blob = await response.blob();
  const file = new File([blob], "test.jpg", { type: "image/jpeg" });

  // Trigger file input
  const input = document.getElementById("imageInput");
  const dataTransfer = new DataTransfer();
  dataTransfer.items.add(file);
  input.files = dataTransfer.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
};
testUpload();
```

### Test Session Save

```javascript
// In browser console
const testSession = async () => {
  // Add a test project first, then save session
  const sessionName = "test-session-" + Date.now();
  document.getElementById("sessionName").value = sessionName;
  document.getElementById("saveSessionBtn").click();
};
testSession();
```

## Backup Commands

### Backup All ManPro Data

```powershell
# Create backup folder
mkdir backup
cd backup

# Export Firestore
gcloud firestore export gs://try1-7d848-backup/manpro-$(Get-Date -Format "yyyyMMdd")

# Download Storage files
gsutil -m cp -r gs://try1-7d848.firebasestorage.app/manpro ./storage-backup/
```

### Restore from Backup

```powershell
# Import Firestore
gcloud firestore import gs://try1-7d848-backup/manpro-20241217

# Upload Storage files
gsutil -m cp -r ./storage-backup/manpro gs://try1-7d848.firebasestorage.app/
```

## Clear Data

### Clear All ManPro Sessions (Firestore)

```javascript
// Run in Firebase Console > Firestore > Query
// Or use Firebase CLI
firebase firestore:delete manpro/sessions/data --recursive
```

### Clear All ManPro Images (Storage)

```bash
# Run in Cloud Shell
gsutil -m rm -r gs://try1-7d848.firebasestorage.app/manpro/images/
```

## Monitor Usage

### Check Storage Size

```bash
gsutil du -sh gs://try1-7d848.firebasestorage.app/manpro/
```

### Check Firestore Document Count

```javascript
// In Firebase Console > Firestore
// Or use Firebase Admin SDK
const snapshot = await db
  .collection("manpro")
  .doc("sessions")
  .collection("data")
  .get();
console.log("Total sessions:", snapshot.size);
```

## Troubleshooting

### Permission Denied

```powershell
# Re-deploy rules
firebase deploy --only firestore:rules,storage:rules

# Check current rules in Console
# Firebase Console → Firestore/Storage → Rules tab
```

### CORS Errors

```powershell
# Apply CORS config
gsutil cors set cors.json gs://try1-7d848.firebasestorage.app
```

### Can't See Data

```javascript
// Check Firebase initialization
console.log("DB:", window.db);
console.log("Storage:", storage);

// Check connection
window.db
  .collection("manpro")
  .doc("sessions")
  .collection("data")
  .get()
  .then((snap) => console.log("Sessions:", snap.size))
  .catch((err) => console.error("Error:", err));
```

## Development vs Production

### Development (Current)

```javascript
// firestore.rules
allow read, write: if true; // Anyone can access
```

### Production (Recommended)

```javascript
// firestore.rules
allow read, write: if request.auth != null; // Must be logged in
```

Update rules and deploy:

```powershell
firebase deploy --only firestore:rules,storage:rules
```
