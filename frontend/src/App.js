import React, { useState, useEffect } from 'react';
import UserPanel from './components/UserPanel';
import SessionPanel from './components/SessionPanel';
import GanttPanel from './components/GanttPanel';
import ProjectTracker from './components/ProjectTracker';
import PreviewPanel from './components/PreviewPanel';
import ChatPanel from './components/ChatPanel';
import AIAnalysisPage from './components/AIAnalysisPage';
import DocumentsManager from './components/DocumentsManager';
import sessionService from './services/sessionService';
import './firebase'; // Initialize Firebase on app load

function App() {
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [rightSectionHidden, setRightSectionHidden] = useState(false); // Hide entire right section
  const [chatCollapsed, setChatCollapsed] = useState(false);
  const [defects, setDefects] = useState([]);
  const [uploadedDocuments, setUploadedDocuments] = useState([]); // Track uploaded documents
  const [documentToPreview, setDocumentToPreview] = useState(null);
  const [docConversions, setDocConversions] = useState({}); // { [docId]: { status, pdfDataUrl } }
  const [showAIAnalysisPage, setShowAIAnalysisPage] = useState(false); // New state for AI page
  const [showDocumentsManager, setShowDocumentsManager] = useState(false); // New state for documents manager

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

  // Log defects for debugging
  useEffect(() => {
    console.log('Defects updated:', defects.length, 'defects loaded');
  }, [defects]);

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
  }, [projects, currentSession, sanitizeProjectsForSave]);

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
      {/* Show AI Analysis Page, Documents Manager, or Main Dashboard */}
      {showDocumentsManager ? (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          background: '#f8fafc'
        }}>
          <div style={{
            padding: '10px 20px',
            background: 'linear-gradient(135deg, #1e293b, #0f172a)',
            borderBottom: '2px solid #334155',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <button
              onClick={() => setShowDocumentsManager(false)}
              style={{
                padding: '8px 12px',
                background: 'rgba(255, 255, 255, 0.1)',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '14px'
              }}
            >
              ← Back
            </button>
          </div>
          <div style={{ flex: 1, overflow: 'auto' }}>
            <DocumentsManager />
          </div>
        </div>
      ) : showAIAnalysisPage ? (
        <AIAnalysisPage 
          defects={defects}
          projects={projects}
          uploadedDocuments={uploadedDocuments}
          onBack={() => setShowAIAnalysisPage(false)}
        />
      ) : (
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
              padding: '10px 20px', 
              background: 'linear-gradient(135deg, #a855f7, #9333ea)', 
              color: 'white', 
              border: 'none', 
              borderRadius: '8px', 
              cursor: 'pointer', 
              fontWeight: 600, 
              fontSize: '14px', 
              textDecoration: 'none', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              gap: '6px',
              minWidth: '160px',
              transition: 'all 0.2s',
              boxShadow: '0 2px 8px rgba(168, 85, 247, 0.4)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.05)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(168, 85, 247, 0.6)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow = '0 2px 8px rgba(168, 85, 247, 0.4)';
            }}
          >
            🤖 TeachAI
          </a>
          <a 
            href="http://localhost:3001" 
            target="_blank" 
            rel="noopener noreferrer"
            style={{ 
              padding: '10px 20px', 
              background: 'linear-gradient(135deg, #6366f1, #4f46e5)', 
              color: 'white', 
              border: 'none', 
              borderRadius: '8px', 
              cursor: 'pointer', 
              fontWeight: 600, 
              fontSize: '14px', 
              textDecoration: 'none', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              gap: '6px',
              minWidth: '160px',
              transition: 'all 0.2s',
              boxShadow: '0 2px 8px rgba(99, 102, 241, 0.4)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.05)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(99, 102, 241, 0.6)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow = '0 2px 8px rgba(99, 102, 241, 0.4)';
            }}
          >
            🔄 AI Workflow
          </a>
          <button
            onClick={() => setRightSectionHidden(!rightSectionHidden)}
            title={rightSectionHidden ? 'Show right panel' : 'Hide right panel'}
            style={{
              padding: '10px 20px',
              background: 'linear-gradient(135deg, #ec4899, #db2777)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              minWidth: '160px',
              transition: 'all 0.2s',
              boxShadow: '0 2px 8px rgba(236, 72, 153, 0.4)'
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'scale(1.05)';
              e.target.style.boxShadow = '0 4px 12px rgba(236, 72, 153, 0.6)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'scale(1)';
              e.target.style.boxShadow = '0 2px 8px rgba(236, 72, 153, 0.4)';
            }}
          >
            {rightSectionHidden ? '▶ Show' : '◀ Hide'}
          </button>
          <button
            onClick={() => setShowAIAnalysisPage(true)}
            title="Open AI Data Analyst"
            style={{
              padding: '10px 20px',
              background: (defects.length > 0 || uploadedDocuments.length > 0 || projects.length > 0) ? 'linear-gradient(135deg, #8b5cf6, #7c3aed)' : 'linear-gradient(135deg, #6b7280, #4b5563)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: (defects.length > 0 || uploadedDocuments.length > 0 || projects.length > 0) ? 'pointer' : 'not-allowed',
              fontWeight: 600,
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              minWidth: '160px',
              transition: 'all 0.2s',
              boxShadow: (defects.length > 0 || uploadedDocuments.length > 0 || projects.length > 0) ? '0 2px 8px rgba(139, 92, 246, 0.4)' : 'none',
              opacity: (defects.length > 0 || uploadedDocuments.length > 0 || projects.length > 0) ? 1 : 0.6
            }}
            disabled={defects.length === 0 && uploadedDocuments.length === 0 && projects.length === 0}
            onMouseEnter={(e) => {
              if (defects.length > 0 || uploadedDocuments.length > 0 || projects.length > 0) {
                e.target.style.transform = 'scale(1.05)';
                e.target.style.boxShadow = '0 4px 12px rgba(139, 92, 246, 0.6)';
              }
            }}
            onMouseLeave={(e) => {
              if (defects.length > 0 || uploadedDocuments.length > 0 || projects.length > 0) {
                e.target.style.transform = 'scale(1)';
                e.target.style.boxShadow = '0 2px 8px rgba(139, 92, 246, 0.4)';
              }
            }}
          >
            🤖 AI Analyst
          </button>
          <button
            onClick={() => setShowDocumentsManager(true)}
            title="Open Documents Manager"
            style={{
              padding: '10px 20px',
              background: 'linear-gradient(135deg, #06b6d4, #0891b2)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              minWidth: '160px',
              transition: 'all 0.2s',
              boxShadow: '0 2px 8px rgba(6, 182, 212, 0.4)'
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'scale(1.05)';
              e.target.style.boxShadow = '0 4px 12px rgba(6, 182, 212, 0.6)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'scale(1)';
              e.target.style.boxShadow = '0 2px 8px rgba(6, 182, 212, 0.4)';
            }}
          >
            📚 Documents
          </button>
        </div>
      </div>

      <div className="dashboard" style={{ marginTop: '50px' }}>
        {/* Left Panel - Users, Sessions & Chat */}
        <div style={{ width: '270px', display: 'flex', flexDirection: 'column', gap: '12px', flexShrink: 0, overflow: 'auto' }}>
          <UserPanel
            users={users}
            setUsers={setUsers}
            collapsed={leftCollapsed}
            setCollapsed={setLeftCollapsed}
          />
          {!leftCollapsed && (
            <div className="panel left-panel">
              <SessionPanel
                sessions={sessions}
                onSave={handleSaveSession}
                onLoad={handleLoadSession}
                currentSession={currentSession}
                onImportWorkflow={handleImportWorkflow}
                onImportDefects={setDefects}
                uploadedDocuments={uploadedDocuments}
                setUploadedDocuments={setUploadedDocuments}
              />
            </div>
          )}
          <ChatPanel
            defects={defects}
            projects={projects}
            uploadedDocuments={uploadedDocuments}
            collapsed={chatCollapsed}
            setCollapsed={setChatCollapsed}
          />
        </div>

        {/* Center - Gantt Chart & Tracker */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, minWidth: 0, overflow: 'visible' }}>
          <div style={{ flexShrink: 0 }}>
            <GanttPanel
              projects={projects}
            />
          </div>
          
          <div style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
            <ProjectTracker
              projects={projects}
              setProjects={setProjects}
              users={users}
              onDocumentClick={setDocumentToPreview}
              docConversions={docConversions}
            />
          </div>
        </div>

        {/* Right Panel - Preview */}
        {!rightSectionHidden && (
          <div style={{ width: '360px', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
            <PreviewPanel
              collapsed={rightCollapsed}
              setCollapsed={setRightCollapsed}
              documentToPreview={documentToPreview}
              docConversions={docConversions}
              updateDocConversion={updateDocConversion}
              persistConvertedPdf={persistConvertedPdf}
            />
          </div>
        )}
      </div>
      
      {/* Hide/Show right section button */}
      {rightSectionHidden && (
        <button
          onClick={() => setRightSectionHidden(false)}
          title="Show right panel"
          style={{
            position: 'fixed',
            right: '12px',
            top: '50%',
            transform: 'translateY(-50%)',
            width: '32px',
            height: '60px',
            background: 'linear-gradient(135deg, #667eea, #764ba2)',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            zIndex: 100,
            transition: 'all 0.2s',
            padding: 0
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'translateY(-50%) scale(1.1)';
            e.target.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.2)';
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'translateY(-50%) scale(1)';
            e.target.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
          }}
        >
          ◀
        </button>
      )}
      </>
      )}
    </>
  );
}

export default App;
