# 📂 ManPro Data Storage Organization

## Overview

ManPro uses a dedicated, organized folder structure in your Firebase project (`try1-7d848`) to keep data separate from the AI Workflow Tool while sharing the same Firebase infrastructure.

## 🗂️ Storage Structure

### Firebase Cloud Storage (Files)

```
gs://try1-7d848.firebasestorage.app/
├── diagrams/                     # AI Workflow Tool (existing)
│   ├── workflow-123.mmd
│   └── workflow-456.mmd
│
└── manpro/                       # ManPro Dashboard (NEW)
    ├── images/                   # Uploaded images
    │   ├── 1734432000000_project-screenshot.png
    │   └── 1734432100000_design-mockup.jpg
    │
    ├── exports/                  # Exported data files (future)
    │   ├── projects-export-2024.json
    │   └── projects-export-2024.csv
    │
    ├── documents/                # Project documents (future)
    │   └── project-spec.pdf
    │
    └── sessions/                 # Session backups (future)
        └── backup-20241217.json
```

### Firestore Database (Data)

```
/databases/(default)/documents/
├── diagrams/                     # AI Workflow Tool (existing)
│   └── {diagramId}
│       ├── content: "..."
│       └── timestamp: 123456789
│
└── manpro/                       # ManPro Dashboard (NEW)
    ├── sessions/
    │   └── data/
    │       └── {sessionName}
    │           ├── rows: [[...]]
    │           ├── timestamp: 123456789
    │           └── type: "session"
    │
    ├── projects/                 # Individual projects (future)
    │   └── data/
    │       └── {projectId}
    │
    ├── users/                    # User data (future)
    │   └── data/
    │       └── {userId}
    │
    └── settings/                 # App settings (future)
        └── data/
            └── {settingKey}
```

## 🎯 Data Organization Benefits

### ✅ Separation of Concerns

- **AI Workflow Tool**: Uses `diagrams/` for everything
- **ManPro**: Uses `manpro/` as root folder
- No data collision between apps

### ✅ Organized by Type

- `manpro/images/` - All uploaded images
- `manpro/sessions/data/` - All saved sessions
- Easy to find and manage specific data types

### ✅ Scalability

- Add new data types without restructuring
- Easy to implement features like:
  - Document uploads → `manpro/documents/`
  - Gantt exports → `manpro/exports/`
  - User avatars → `manpro/users/avatars/`

### ✅ Security

- Apply granular security rules per folder
- Different permissions for images vs sessions
- Easy to audit access logs

## 🔒 Security Rules

### Storage Rules

```javascript
// Allow read/write to specific ManPro folders
match /manpro/{dataType}/{fileId} {
  allow read: if true;
  allow write: if request.auth != null; // Require auth in production
}
```

### Firestore Rules

```javascript
// Allow read/write to ManPro collections
match /manpro/{collectionType}/{documentId} {
  allow read: if true;
  allow write: if request.auth != null; // Require auth in production
}
```

## 📊 Current Usage

| Location                | Purpose         | Example Path                                 |
| ----------------------- | --------------- | -------------------------------------------- |
| `manpro/images/`        | Uploaded images | `manpro/images/1734432000000_screenshot.png` |
| `manpro/sessions/data/` | Saved sessions  | `manpro/sessions/data/my-project-v1`         |

## 🚀 Deploying Storage Rules

After updating any rules files, deploy them:

```powershell
cd "c:\Users\rohit\Desktop\New folder (2)\idea_engine\webaii\Manpro"

# Deploy all rules
firebase deploy --only firestore:rules,storage:rules

# Or deploy specific rules
firebase deploy --only firestore:rules
firebase deploy --only storage:rules
```

## 🔍 Viewing Data in Console

### Firestore Data

1. Go to Firebase Console → Firestore Database
2. Navigate to `manpro/sessions/data/`
3. View all saved sessions

### Storage Files

1. Go to Firebase Console → Storage
2. Navigate to `manpro/images/`
3. View all uploaded images

## 🧹 Data Management

### Clear All ManPro Data

```javascript
// Firestore - delete manpro collection
firebase
  .firestore()
  .collection("manpro")
  .doc("sessions")
  .collection("data")
  .get()
  .then((snapshot) => {
    snapshot.forEach((doc) => doc.ref.delete());
  });

// Storage - delete manpro folder (use Cloud Console or gsutil)
```

### Backup ManPro Data

```powershell
# Export Firestore
gcloud firestore export gs://try1-7d848-backup/manpro-backup

# Download Storage files
gsutil -m cp -r gs://try1-7d848.firebasestorage.app/manpro ./backup/
```

## 📈 Future Enhancements

### Planned Data Types

- `manpro/exports/` - JSON/CSV exports with timestamps
- `manpro/documents/` - Project documentation files
- `manpro/projects/data/` - Individual project metadata
- `manpro/users/data/` - User profiles and preferences
- `manpro/analytics/` - Usage statistics and logs

### Advanced Features

- **Versioning**: Keep history of session changes
- **Collaboration**: Share sessions between users
- **Sync**: Real-time updates across devices
- **Offline**: Cache data for offline access

## 🔗 Integration with AI Workflow Tool

Both apps share the same Firebase project but use separate folders:

```
Firebase Project: try1-7d848
├── Firestore
│   ├── diagrams/           ← AI Workflow Tool
│   └── manpro/             ← ManPro Dashboard
│
└── Storage
    ├── diagrams/           ← AI Workflow Tool
    └── manpro/             ← ManPro Dashboard
```

This allows:

- Shared authentication (if added)
- Shared billing and quotas
- Unified monitoring and analytics
- Independent data management
