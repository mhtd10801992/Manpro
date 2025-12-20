# ManPro - Project Management Dashboard (React Version)

## Overview

This is a React-based project management dashboard with Gantt chart visualization, converted from the original HTML/CSS/JavaScript version.

## Structure

```
Manpro/
├── frontend/              # React application
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   ├── UserPanel.js
│   │   │   ├── SessionPanel.js
│   │   │   ├── GanttPanel.js
│   │   │   ├── ProjectTracker.js
│   │   │   └── PreviewPanel.js
│   │   ├── App.js
│   │   ├── index.js
│   │   └── index.css
│   └── package.json
├── backend/               # Service layer
│   ├── sessionService.js
│   ├── projectService.js
│   ├── ganttService.js
│   └── package.json
├── Index.html            # Original HTML (preserved)
├── script.js             # Original JS (preserved)
└── style.css             # Original CSS (preserved)
```

## Features

### ✅ User Management

- Add and track users
- User list with local storage persistence
- Datalist autocomplete for user assignment

### ✅ Project Tracking

- Add/edit/delete projects
- Track project details: name, assigned user, start/end dates, status, completion %
- Export to JSON/CSV
- Clear all projects

### ✅ Gantt Chart Visualization

- Powered by Frappe Gantt library
- Auto-updates when project data changes
- Collapsible panel with smooth animations
- Flexible date format support (ISO, US format, etc.)

### ✅ Session Management

- Save/load project sessions
- LocalStorage fallback (Firebase Firestore support ready)
- Persistent session list

### ✅ Image Preview

- Upload and preview images
- Square aspect ratio preview area
- Upload progress indicator

### ✅ Responsive Layout

- Three-panel design (users, center workspace, preview)
- Collapsible side panels with state persistence
- Fixed Gantt (top) and Tracker (bottom) panels
- Smooth transitions and animations

## Setup Instructions

### Frontend Setup

1. Navigate to the frontend directory:

   ```powershell
   cd "c:\Users\rohit\Desktop\New folder (2)\idea_engine\webaii\Manpro\frontend"
   ```

2. Install dependencies:

   ```powershell
   npm install
   ```

3. Start the development server:

   ```powershell
   npm start
   ```

4. The app will open at `http://localhost:3000`

### Backend Services

The backend services are pure JavaScript modules that are imported directly by the React components:

- `sessionService.js` - Session save/load with localStorage/Firebase fallback
- `projectService.js` - Project data utilities and export functions
- `ganttService.js` - Gantt chart data preparation and date parsing

No server setup required - services run client-side.

## Key Differences from Original

### Architecture

- **Original**: Vanilla JS with direct DOM manipulation
- **React**: Component-based architecture with state management

### State Management

- **Original**: Manual event listeners and DOM queries
- **React**: React hooks (useState, useEffect, useRef)

### Data Flow

- **Original**: Global variables and localStorage
- **React**: Props and centralized state in App.js

### Gantt Integration

- **Original**: Direct library instantiation
- **React**: useEffect lifecycle hooks with ref management

## Firebase Configuration (Optional)

To enable Firebase Firestore for cloud sessions:

1. Initialize Firebase in your app:

   ```javascript
   import { initializeApp } from "firebase/app";
   import { getFirestore } from "firebase/firestore";

   const firebaseConfig = {
     // Your config here
   };

   const app = initializeApp(firebaseConfig);
   const db = getFirestore(app);
   window.db = db;
   ```

2. Update `backend/sessionService.js`:
   ```javascript
   const hasFirestore = true; // Change to true
   ```

## Build for Production

```powershell
cd frontend
npm run build
```

The optimized build will be in `frontend/build/` directory.

## Technologies Used

- **React 18** - UI framework
- **Frappe Gantt** - Gantt chart visualization
- **Firebase** - Optional cloud storage (Firestore)
- **LocalStorage** - Client-side persistence

## Browser Support

- Modern browsers (Chrome, Firefox, Safari, Edge)
- ES6+ JavaScript features
- CSS Grid and Flexbox layout

## License

MIT
