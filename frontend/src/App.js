import React, { useState, useEffect } from 'react';
import UserPanel from './components/UserPanel';
import SessionPanel from './components/SessionPanel';
import GanttPanel from './components/GanttPanel';
import ProjectTracker from './components/ProjectTracker';
import PreviewPanel from './components/PreviewPanel';
import sessionService from './services/sessionService';
import './firebase'; // Initialize Firebase on app load

function App() {
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [ganttCollapsed, setGanttCollapsed] = useState(false);
  const [documentToPreview, setDocumentToPreview] = useState(null);
  const [docConversions, setDocConversions] = useState({}); // { [docId]: { status, pdfDataUrl } }

  // Load initial data from Firebase/localStorage
  useEffect(() => {
    const loadInitialData = async () => {
      // Load users from Firebase
      const loadedUsers = await sessionService.loadUsers();
      if (loadedUsers.length > 0) {
        setUsers(loadedUsers);
      }

      const savedLeftCollapsed = localStorage.getItem('leftCollapsed') === '1';
      setLeftCollapsed(savedLeftCollapsed);

      // Load available sessions
      const sessionNames = await sessionService.getAllSessions();
      setSessions(sessionNames);
    };
    
    loadInitialData();
  }, []);

  // Save users to Firebase/localStorage whenever they change
  useEffect(() => {
    if (users.length > 0) {
      sessionService.saveUsers(users);
    }
  }, [users]);

  // Save left panel collapse state
  useEffect(() => {
    localStorage.setItem('leftCollapsed', leftCollapsed ? '1' : '0');
  }, [leftCollapsed]);

  // Remove undefined values from objects (Firestore doesn't allow undefined)
  const removeUndefined = (obj) => {
    if (Array.isArray(obj)) {
      return obj.map(item => removeUndefined(item));
    }
    if (obj !== null && typeof obj === 'object') {
      const cleaned = {};
      Object.keys(obj).forEach(key => {
        const value = obj[key];
        if (value !== undefined) {
          cleaned[key] = removeUndefined(value);
        }
      });
      return cleaned;
    }
    return obj;
  };

  // Build a sanitized project list for saving (no large base64 blobs)
  const sanitizeProjectsForSave = (list) => {
    const sanitized = list.map(p => {
      const docs = (p.documents || []).map(d => ({
        id: d.id,
        name: d.name || '',
        type: d.type || '',
        size: d.size || 0,
        uploadedAt: d.uploadedAt || '',
        storageUrl: d.storageUrl || '',
        storagePath: d.storagePath || '',
        isSharePointUrl: d.isSharePointUrl || false
      }));
      const sanitizedProject = {
        id: p.id,
        name: p.name || '',
        assigned: p.assigned || '',
        start: p.start || '',
        end: p.end || '',
        status: p.status || 'Active',
        percent: p.percent || 0
      };
      // Recursively sanitize sub-activities and their documents
      if (p.subActivities && p.subActivities.length > 0) {
        sanitizedProject.subActivities = p.subActivities.map(sub => {
          const subDocs = (sub.documents || []).map(d => ({
            id: d.id,
            name: d.name || '',
            type: d.type || '',
            size: d.size || 0,
            uploadedAt: d.uploadedAt || '',
            storageUrl: d.storageUrl || '',
            storagePath: d.storagePath || '',
            isSharePointUrl: d.isSharePointUrl || false
          }));
          const sanitizedSub = {
            id: sub.id,
            name: sub.name || '',
            assigned: sub.assigned || '',
            start: sub.start || '',
            end: sub.end || '',
            status: sub.status || 'Active',
            percent: sub.percent || 0
          };
          if (sub.customData && Object.keys(sub.customData).length > 0) {
            sanitizedSub.customData = sub.customData;
          }
          if (subDocs.length > 0) {
            sanitizedSub.documents = subDocs;
          }
          if (sub.subActivities && sub.subActivities.length > 0) {
            sanitizedSub.subActivities = sub.subActivities;
          }
          return sanitizedSub;
        });
      }
      if (p.customData && Object.keys(p.customData).length > 0) {
        sanitizedProject.customData = p.customData;
      }
      if (docs.length > 0) {
        sanitizedProject.documents = docs;
      }
      return sanitizedProject;
    });
    
    // Remove any remaining undefined values
    return removeUndefined(sanitized);
  };

  // Auto-save projects when they change if there's an active session
  useEffect(() => {
    if (!currentSession || projects.length === 0) return;

    const autoSaveTimer = setTimeout(async () => {
      const sessionData = {
        projects: sanitizeProjectsForSave(projects),
        timestamp: Date.now()
      };

      try {
        await sessionService.saveSession(currentSession, sessionData);
        console.log(`Auto-saved to session: ${currentSession}`);
      } catch (error) {
        console.error('Auto-save failed:', error);
      }
    }, 1000); // Debounce: wait 1 second after last change before saving

    return () => clearTimeout(autoSaveTimer);
  }, [projects, currentSession]);

  const handleSaveSession = async (sessionName) => {
    // Save sanitized project objects to avoid payload/quota limits
    const sessionData = {
      projects: sanitizeProjectsForSave(projects),
      timestamp: Date.now()
    };

    await sessionService.saveSession(sessionName, sessionData);
    
    // Set as current active session for auto-save
    setCurrentSession(sessionName);
    
    // Update sessions list
    const sessionNames = await sessionService.getAllSessions();
    setSessions(sessionNames);
    
    alert(`Session "${sessionName}" saved with ${projects.length} projects!\nAuto-save enabled.`);
  };

  const handleLoadSession = async (sessionName) => {
    const sessionData = await sessionService.loadSession(sessionName);
    
    if (sessionData) {
      // Handle both old format (array of rows) and new format (object with projects)
      let loadedProjects;
      if (Array.isArray(sessionData)) {
        // Old format: array of row data
        loadedProjects = sessionData.map((row, idx) => ({
          id: Date.now() + idx,
          name: row[0] || '',
          assigned: row[1] || '',
          start: row[2] || '',
          end: row[3] || '',
          status: row[4] || 'Active',
          percent: parseInt(row[5]) || 0,
          subActivities: []
        }));
      } else {
        // New format: object with projects property
        loadedProjects = sessionData.projects || [];
      }
      
      setProjects(loadedProjects);
      // Set as current active session for auto-save
      setCurrentSession(sessionName);
      alert(`Session "${sessionName}" loaded with ${loadedProjects.length} projects!\nAuto-save enabled.`);
    } else {
      alert(`Session "${sessionName}" not found.`);
    }
  };

  const handleImportWorkflow = async () => {
    try {
      const result = await sessionService.importFromWorkflow();
      
      if (result && result.projects && result.projects.length > 0) {
        setProjects(result.projects);
        setCurrentSession(null); // Clear current session since this is new data
        
        // Show success message with custom columns info
        let message = `✅ Successfully imported workflow!\n\n${result.projects.length} project(s) created from workflow.`;
        if (result.customColumns && result.customColumns.length > 0) {
          message += `\n\n${result.customColumns.length} custom column(s) detected:\n• ${result.customColumns.join('\n• ')}`;
          message += `\n\nNote: Custom columns must be manually added in ProjectTracker.`;
        }
        message += `\n\nDon't forget to save this as a new session!`;
        
        alert(message);
      } else {
        alert('No projects were created from the workflow. Please check the workflow structure.');
      }
    } catch (error) {
      alert(`❌ Import failed: ${error.message}\n\nPlease make sure:\n1. AI-Workflow-Tool has exported a workflow\n2. Firebase storage is accessible`);
      console.error('Import workflow error:', error);
    }
  };

  // Update conversion status map for documents
  const updateDocConversion = (docId, update) => {
    setDocConversions(prev => ({
      ...prev,
      [docId]: { ...(prev[docId] || {}), ...update }
    }));
  };

  // Persist converted PDF into the corresponding document within projects state
  const persistConvertedPdf = (docId, pdfDataUrl) => {
    setProjects(prev => prev.map(p => {
      const docs = p.documents || [];
      const updatedDocs = docs.map(d => d.id === docId ? { ...d, convertedPdfData: pdfDataUrl } : d);
      return { ...p, documents: updatedDocs };
    }));
  };

  return (
    <>
      {/* Top Navigation Bar */}
      <div style={{ 
        position: 'fixed', 
        top: 0, 
        left: 0, 
        right: 0, 
        height: '50px',
        background: 'linear-gradient(135deg, #1e293b, #0f172a)',
        borderBottom: '2px solid #334155',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 20px',
        zIndex: 100,
        boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '24px' }}>📊</span>
          <h1 style={{ margin: 0, fontSize: '20px', color: '#e5e7eb', fontWeight: 600 }}>ManPro Dashboard</h1>
          {currentSession && (
            <span style={{ 
              padding: '4px 12px', 
              background: 'linear-gradient(135deg, #065f46, #047857)', 
              borderRadius: '6px', 
              fontSize: '13px', 
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <span style={{ color: '#6ee7b7' }}>●</span>
              {currentSession}
              <span style={{ fontSize: '11px', color: '#86efac' }}>(auto-save)</span>
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <a 
            href="http://localhost:5173" 
            target="_blank" 
            rel="noopener noreferrer"
            style={{ 
              padding: '8px 16px', 
              background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)', 
              color: 'white', 
              border: 'none', 
              borderRadius: '8px', 
              cursor: 'pointer', 
              fontWeight: 600, 
              fontSize: '14px', 
              textDecoration: 'none', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px',
              transition: 'transform 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            🤖 TeachAI
          </a>
          <a 
            href="http://localhost:3001" 
            target="_blank" 
            rel="noopener noreferrer"
            style={{ 
              padding: '8px 16px', 
              background: 'linear-gradient(135deg, #7e22ce, #6366f1)', 
              color: 'white', 
              border: 'none', 
              borderRadius: '8px', 
              cursor: 'pointer', 
              fontWeight: 600, 
              fontSize: '14px', 
              textDecoration: 'none', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px',
              transition: 'transform 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            🔄 AI Workflow Tool
          </a>
        </div>
      </div>

      <div className="dashboard" style={{ marginTop: '65px', paddingTop: '10px' }}>
        {/* Left Panel - Users & Sessions */}
        <div>
          <UserPanel
            users={users}
            setUsers={setUsers}
            collapsed={leftCollapsed}
            setCollapsed={setLeftCollapsed}
          />
          {!leftCollapsed && (
            <div className="panel left-panel" style={{ marginTop: '12px' }}>
              <SessionPanel
                sessions={sessions}
                onSave={handleSaveSession}
                onLoad={handleLoadSession}
                currentSession={currentSession}
                onImportWorkflow={handleImportWorkflow}
              />
            </div>
          )}
        </div>

        {/* Center Column - Gantt & Tracker */}
        <div className="center-column">
          <GanttPanel
            projects={projects}
            collapsed={ganttCollapsed}
            setCollapsed={setGanttCollapsed}
          />

          <ProjectTracker
            projects={projects}
            setProjects={setProjects}
            users={users}
            onDocumentClick={setDocumentToPreview}
            docConversions={docConversions}
          />
        </div>
      </div>

      {/* Collapse button for preview panel */}
      {/* Removed - using horizontal resize handle on PreviewPanel instead */}

      {/* Right Panel - Preview - Fixed to right side */}
      <PreviewPanel
        collapsed={rightCollapsed}
        setCollapsed={setRightCollapsed}
        documentToPreview={documentToPreview}
        docConversions={docConversions}
        updateDocConversion={updateDocConversion}
        persistConvertedPdf={persistConvertedPdf}
      />
    </>
  );
}

export default App;
