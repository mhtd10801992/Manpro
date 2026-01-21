import React, { useState, useRef, useEffect } from 'react';
import projectService from '../services/projectService';

// Light color palette
const lightColors = [
  '#fce7f3', // light pink
  '#dbeafe', // light blue
  '#dcfce7', // light green
  '#fef3c7', // light yellow
  '#f3e8ff', // light purple
  '#e0e7ff', // light indigo
  '#cffafe', // light cyan
  '#fecaca', // light red
  '#fed7aa', // light orange
  '#f5d5e3', // light rose
];

// Generate random light color
const getRandomLightColor = () => {
  return lightColors[Math.floor(Math.random() * lightColors.length)];
};

// Get deterministic light color based on ID
const getLightColorById = (id, field) => {
  const hash = (id.toString() + (field || '')).split('').reduce((acc, char) => {
    return acc + char.charCodeAt(0);
  }, 0);
  return lightColors[hash % lightColors.length];
};

function ProjectTracker({ projects, setProjects, users, onDocumentClick, docConversions }) {
  const [newProject, setNewProject] = useState({
    name: '',
    assigned: '',
    start: '',
    end: '',
    status: 'Active',
    percent: 0
  });
  const [newSubActivity, setNewSubActivity] = useState({
    name: '',
    assigned: '',
    start: '',
    end: '',
    status: 'Active',
    percent: 0
  });
  const [expandedProjects, setExpandedProjects] = useState(new Set());
  const [expandedSubActivities, setExpandedSubActivities] = useState(new Set());
  const [addingSubTo, setAddingSubTo] = useState(null);
  const [height, setHeight] = useState(240);
  const [width, setWidth] = useState(null); // null means use default CSS calc
  const [leftPos, setLeftPos] = useState(272); // 260px sidebar + 12px gap
  const [customColumns, setCustomColumns] = useState([]);
  const [newColumnName, setNewColumnName] = useState('');
  const [showColumnDialog, setShowColumnDialog] = useState(false);
  const [trackerHeaderCollapsed, setTrackerHeaderCollapsed] = useState(false);
  const [inputRowColors, setInputRowColors] = useState({
    name: getRandomLightColor(),
    assigned: getRandomLightColor(),
    start: getRandomLightColor(),
    end: getRandomLightColor(),
    status: getRandomLightColor(),
    percent: getRandomLightColor()
  });
  const [subActivityRowColors, setSubActivityRowColors] = useState({
    name: getRandomLightColor(),
    assigned: getRandomLightColor(),
    start: getRandomLightColor(),
    end: getRandomLightColor(),
    status: getRandomLightColor()
  });
  const [uploadingProjectId, setUploadingProjectId] = useState(null);
  const [addingUrlToProjectId, setAddingUrlToProjectId] = useState(null);
  const [sharePointUrlInput, setSharePointUrlInput] = useState('');
    const [addingUrlToSubActivityId, setAddingUrlToSubActivityId] = useState(null);
    const [subActivityUrlInput, setSubActivityUrlInput] = useState('');
  const isDragging = useRef(false);
  const isHorizontalDraggingLeft = useRef(false);
  const isHorizontalDraggingRight = useRef(false);
  const panelRef = useRef(null);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (isDragging.current) {
        const panelRect = panelRef.current.getBoundingClientRect();
        const newHeight = window.innerHeight - e.clientY;
        
        if (newHeight >= 150 && newHeight <= 800) {
          setHeight(newHeight);
        }
      }
      
      if (isHorizontalDraggingLeft.current) {
        const newLeft = e.clientX;
        if (newLeft >= 272 && newLeft <= 600) {
          setLeftPos(newLeft);
          if (width) {
            const newWidth = width + (leftPos - newLeft);
            if (newWidth >= 400) {
              setWidth(newWidth);
            }
          }
        }
      }
      
      if (isHorizontalDraggingRight.current) {
        const panelRect = panelRef.current.getBoundingClientRect();
        const newWidth = e.clientX - panelRect.left;
        if (newWidth >= 400 && newWidth <= 1600) {
          setWidth(newWidth);
        }
      }
    };

    const handleMouseUp = () => {
      isDragging.current = false;
      isHorizontalDraggingLeft.current = false;
      isHorizontalDraggingRight.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const handleMouseDown = () => {
    isDragging.current = true;
    document.body.style.cursor = 'ns-resize';
    document.body.style.userSelect = 'none';
  };

  const handleHorizontalLeftMouseDown = () => {
    isHorizontalDraggingLeft.current = true;
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
  };

  const handleHorizontalRightMouseDown = () => {
    isHorizontalDraggingRight.current = true;
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
  };

  const handleAddColumn = () => {
    if (newColumnName.trim()) {
      setCustomColumns([...customColumns, { id: Date.now(), name: newColumnName.trim() }]);
      setNewColumnName('');
      setShowColumnDialog(false);
    }
  };

  const handleDeleteColumn = (columnId) => {
    setCustomColumns(customColumns.filter(col => col.id !== columnId));
    // Remove column data from all projects
    const updatedProjects = projects.map(project => {
      const newCustomData = { ...(project.customData || {}) };
      delete newCustomData[columnId];
      const updatedSubs = project.subActivities?.map(sub => {
        const newSubCustomData = { ...(sub.customData || {}) };
        delete newSubCustomData[columnId];
        return { ...sub, customData: newSubCustomData };
      });
      return { ...project, customData: newCustomData, subActivities: updatedSubs };
    });
    setProjects(updatedProjects);
  };

  const handleCustomDataChange = (projectId, columnId, value, isSubActivity = false, subId = null) => {
    const updatedProjects = projects.map(project => {
      if (isSubActivity && project.id === projectId) {
        const updatedSubs = project.subActivities.map(sub => {
          if (sub.id === subId) {
            return { ...sub, customData: { ...(sub.customData || {}), [columnId]: value } };
          }
          return sub;
        });
        return { ...project, subActivities: updatedSubs };
      } else if (project.id === projectId) {
        return { ...project, customData: { ...(project.customData || {}), [columnId]: value } };
      }
      return project;
    });
    setProjects(updatedProjects);
  };

  const calculateProjectPercent = (subActivities) => {
    if (!subActivities || subActivities.length === 0) return 0;
    const total = subActivities.reduce((sum, sub) => sum + (sub.percent || 0), 0);
    return Math.round(total / subActivities.length);
  };

  const handleAddProject = () => {
    if (!newProject.name.trim() || !newProject.assigned.trim()) return;
    
    setProjects([...projects, { ...newProject, id: Date.now(), subActivities: [] }]);
    
    // Reset form and regenerate colors
    setNewProject({
      name: '',
      assigned: '',
      start: '',
      end: '',
      status: 'Active',
      percent: 0
    });
    
    // Regenerate input row colors
    setInputRowColors({
      name: getRandomLightColor(),
      assigned: getRandomLightColor(),
      start: getRandomLightColor(),
      end: getRandomLightColor(),
      status: getRandomLightColor(),
      percent: getRandomLightColor()
    });
  };

  const handleAddSubActivity = (parentId) => {
    if (!newSubActivity.name.trim() || !newSubActivity.assigned.trim()) return;
    
    setProjects(projects.map(p => {
      if (p.id === parentId) {
        const subActivities = [...(p.subActivities || []), { ...newSubActivity, id: Date.now() }];
        return {
          ...p,
          subActivities: subActivities,
          percent: calculateProjectPercent(subActivities)
        };
      }
      return p;
    }));
    
    // Reset form and close
    setNewSubActivity({
      name: '',
      assigned: '',
      start: '',
      end: '',
      status: 'Active',
      percent: 0
    });
    setAddingSubTo(null);
    
    // Regenerate sub-activity input row colors
    setSubActivityRowColors({
      name: getRandomLightColor(),
      assigned: getRandomLightColor(),
      start: getRandomLightColor(),
      end: getRandomLightColor(),
      status: getRandomLightColor()
    });
  };

  const handleDeleteProject = (id) => {
    setProjects(projects.filter(p => p.id !== id));
  };

  const handleDeleteSubActivity = (parentId, subId) => {
    setProjects(projects.map(p => {
      if (p.id === parentId) {
        const subActivities = (p.subActivities || []).filter(s => s.id !== subId);
        return {
          ...p,
          subActivities: subActivities,
          percent: calculateProjectPercent(subActivities)
        };
      }
      return p;
    }));
  };

  const handleUpdateSubActivity = (parentId, subId, field, value) => {
    setProjects(projects.map(p => {
      if (p.id === parentId) {
        const subActivities = (p.subActivities || []).map(sub => 
          sub.id === subId ? { ...sub, [field]: value } : sub
        );
        return {
          ...p,
          subActivities: subActivities,
          percent: calculateProjectPercent(subActivities)
        };
      }
      return p;
    }));
  };

  const toggleExpand = (id) => {
    const newExpanded = new Set(expandedProjects);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedProjects(newExpanded);
  };

  const toggleSubActivityExpand = (id) => {
    const newExpanded = new Set(expandedSubActivities);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedSubActivities(newExpanded);
  };

  const handleExportJSON = () => {
    const json = projectService.exportJSON(projects);
    projectService.download('projects.json', json);
  };

  const handleExportCSV = () => {
    const csv = projectService.exportCSV(projects);
    projectService.download('projects.csv', csv);
  };

  const handleClearAll = () => {
    if (window.confirm('Clear all projects?')) {
      setProjects([]);
    }
  };

  const handleDocumentUpload = (projectId, event) => {
    const file = event.target.files[0];
    if (!file) return;

    const validTypes = ['application/pdf', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'];
    
    if (!validTypes.includes(file.type)) {
      alert('Please upload a PDF or PowerPoint file');
      return;
    }

    setUploadingProjectId(projectId);

    // Upload to Firebase Storage
    (async () => {
      try {
        const { getStorage, ref, uploadBytes, getDownloadURL } = await import('firebase/storage');
        const storage = getStorage();
        
        // Create a unique path: documents/{projectId}/{timestamp}_{filename}
        const timestamp = Date.now();
        const storagePath = `documents/${projectId}/${timestamp}_${file.name}`;
        const storageRef = ref(storage, storagePath);
        
        // Upload file
        await uploadBytes(storageRef, file);
        
        // Get download URL
        const downloadURL = await getDownloadURL(storageRef);
        
        // Add document with storage URL
        setProjects(projects.map(p => {
          if (p.id === projectId) {
            const documents = p.documents || [];
            documents.push({
              id: timestamp,
              name: file.name,
              type: file.type,
              size: file.size,
              storageUrl: downloadURL,
              storagePath: storagePath,
              uploadedAt: new Date().toLocaleDateString()
            });
            return { ...p, documents };
          }
          return p;
        }));
        
        setUploadingProjectId(null);
        event.target.value = ''; // Reset file input
      } catch (error) {
        console.error('Upload to Firebase Storage failed:', error);
        alert('Upload failed. Using local storage fallback.');
        
        // Fallback to base64 data URL
        const reader = new FileReader();
        reader.onload = (e) => {
          setProjects(projects.map(p => {
            if (p.id === projectId) {
              const documents = p.documents || [];
              documents.push({
                id: Date.now(),
                name: file.name,
                type: file.type,
                size: file.size,
                data: e.target.result,
                uploadedAt: new Date().toLocaleDateString()
              });
              return { ...p, documents };
            }
            return p;
          }));
          setUploadingProjectId(null);
          event.target.value = '';
        };
        reader.readAsDataURL(file);
      }
    })();
  };

  const handleDeleteDocument = (projectId, docId) => {
    const project = projects.find(p => p.id === projectId);
    const doc = project?.documents?.find(d => d.id === docId);
    
    // Delete from Firebase Storage if it exists
    if (doc?.storagePath) {
      (async () => {
        try {
          const { getStorage, ref, deleteObject } = await import('firebase/storage');
          const storage = getStorage();
          const storageRef = ref(storage, doc.storagePath);
          await deleteObject(storageRef);
          console.log('Deleted from Firebase Storage:', doc.storagePath);
        } catch (error) {
          console.error('Failed to delete from Firebase Storage:', error);
        }
      })();
    }
    
    // Remove from state
    setProjects(projects.map(p => {
      if (p.id === projectId) {
        return {
          ...p,
          documents: (p.documents || []).filter(d => d.id !== docId)
        };
      }
      return p;
    }));
  };

  const handleAddSharePointUrl = (projectId) => {
    if (!sharePointUrlInput.trim()) {
      alert('Please enter a SharePoint or OneDrive URL');
      return;
    }

    try {
      let docUrl = sharePointUrlInput.trim();
      let docName = 'SharePoint Document';
      
      // Extract URL from iframe embed code if needed
      if (docUrl.includes('<iframe')) {
        const srcMatch = docUrl.match(/src="([^"]+)"/);
        if (srcMatch) {
          docUrl = srcMatch[1];
        }
      }

      // Decode HTML entities
      docUrl = docUrl.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

      // Try to extract filename from URL
      const fileMatch = docUrl.match(/[^/\\&\?]+\.\w{3,4}(?=([\?&].*$|$))/);
      if (fileMatch) {
        docName = fileMatch[0];
      }

      // Determine document type from URL
      let docType = 'application/pdf';
      if (docUrl.includes('.ppt') || docUrl.includes('powerpoint') || docUrl.includes('presentation')) {
        docType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
      }

      // Add document with SharePoint URL
      setProjects(projects.map(p => {
        if (p.id === projectId) {
          const documents = p.documents || [];
          documents.push({
            id: Date.now(),
            name: docName,
            type: docType,
            size: 0,
            storageUrl: docUrl,
            isSharePointUrl: true,
            uploadedAt: new Date().toLocaleDateString()
          });
          return { ...p, documents };
        }
        return p;
      }));

      setSharePointUrlInput('');
      setAddingUrlToProjectId(null);
    } catch (error) {
      console.error('Error adding SharePoint URL:', error);
      alert('Failed to add URL. Please check the format.');
    }
  };

  const handleAddSubActivityUrl = (projectId, subId) => {
    if (!subActivityUrlInput.trim()) {
      alert('Please enter a SharePoint or OneDrive URL');
      return;
    }

    try {
      let docUrl = subActivityUrlInput.trim();
      let docName = 'SharePoint Document';
      
      // Extract URL from iframe embed code if needed
      if (docUrl.includes('<iframe')) {
        const srcMatch = docUrl.match(/src="([^"]+)"/);
        if (srcMatch) {
          docUrl = srcMatch[1];
        }
      }

      // Decode HTML entities
      docUrl = docUrl.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

      // Try to extract filename from URL
      const fileMatch = docUrl.match(/[^/\\&\?]+\.\w{3,4}(?=([\?&].*$|$))/);
      if (fileMatch) {
        docName = fileMatch[0];
      }

      // Determine document type from URL
      let docType = 'application/pdf';
      if (docUrl.includes('.ppt') || docUrl.includes('powerpoint') || docUrl.includes('presentation')) {
        docType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
      }

      // Add document to sub-activity
      setProjects(projects.map(p => {
        if (p.id === projectId) {
          const subActivities = (p.subActivities || []).map(sub => {
            if (sub.id === subId) {
              const documents = sub.documents || [];
              documents.push({
                id: Date.now(),
                name: docName,
                type: docType,
                size: 0,
                storageUrl: docUrl,
                isSharePointUrl: true,
                uploadedAt: new Date().toLocaleDateString()
              });
              return { ...sub, documents };
            }
            return sub;
          });
          return { ...p, subActivities };
        }
        return p;
      }));

      setSubActivityUrlInput('');
      setAddingUrlToSubActivityId(null);
    } catch (error) {
      console.error('Error adding SharePoint URL:', error);
      alert('Failed to add URL. Please check the format.');
    }
  };

  const handleDeleteSubActivityDocument = (projectId, subId, docId) => {
    setProjects(projects.map(p => {
      if (p.id === projectId) {
        const subActivities = (p.subActivities || []).map(sub => {
          if (sub.id === subId) {
            return {
              ...sub,
              documents: (sub.documents || []).filter(d => d.id !== docId)
            };
          }
          return sub;
        });
        return { ...p, subActivities };
      }
      return p;
    }));
  };

  const getDocumentIcon = (type) => {
    if (type.includes('pdf')) return '📄';
    if (type.includes('powerpoint') || type.includes('presentation')) return '📊';
    return '📎';
  };

  return (
    <div 
      ref={panelRef} 
      id="trackerPanel" 
      className="panel center-panel" 
      style={{ 
        height: `${height}px`,
        width: width ? `${width}px` : undefined,
        left: width ? `${leftPos}px` : undefined,
        right: width ? 'auto' : undefined
      }}
    >
      <div className="horizontal-resize-handle-left" onMouseDown={handleHorizontalLeftMouseDown} />
      <div className="horizontal-resize-handle-right" onMouseDown={handleHorizontalRightMouseDown} />
      <div className="tracker-handle" onMouseDown={handleMouseDown} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <h3 style={{ marginBottom: 0 }}>Project Tracker</h3>
        <button
          className="collapse-btn"
          onClick={() => setTrackerHeaderCollapsed(!trackerHeaderCollapsed)}
          aria-label="Toggle tracker header"
          style={{ position: 'static', transform: 'none', width: '36px', height: '36px' }}
        >
          {trackerHeaderCollapsed ? '▼' : '▲'}
        </button>
      </div>

      {!trackerHeaderCollapsed && (
        <>
          <div className="tracker-actions">
            <button onClick={handleExportJSON}>Export JSON</button>
            <button onClick={handleExportCSV}>Export CSV</button>
            <button onClick={() => setShowColumnDialog(!showColumnDialog)}>
              {showColumnDialog ? 'Close Columns' : 'Add Column'}
            </button>
            <button className="secondary" onClick={handleClearAll}>
              Clear All
            </button>
          </div>

          {showColumnDialog && (
            <div className="column-dialog">
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
                <input
                  type="text"
                  placeholder="Column name"
                  value={newColumnName}
                  onChange={(e) => setNewColumnName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddColumn()}
                  style={{ flex: 1 }}
                />
                <button onClick={handleAddColumn}>Add</button>
              </div>
              {customColumns.length > 0 && (
                <div>
                  <p style={{ fontSize: '11px', color: '#9ca3af', marginBottom: '4px' }}>Custom Columns:</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {customColumns.map(col => (
                      <span key={col.id} style={{ 
                        background: '#1e293b', 
                        padding: '4px 8px', 
                        borderRadius: '4px', 
                        fontSize: '11px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}>
                        {col.name}
                        <button 
                          onClick={() => handleDeleteColumn(col.id)}
                          style={{ 
                            background: 'none', 
                            border: 'none', 
                            color: '#ef4444', 
                            cursor: 'pointer',
                            padding: '0',
                            fontSize: '14px'
                          }}
                        >×</button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      <div className="project-table-wrapper" style={{ overflowX: 'auto' }}>
        <table className="project-table">
          <thead>
            <tr>
              <th>Project</th>
              <th>Department</th>
              <th>Start</th>
              <th>End</th>
              <th>Status</th>
              <th>Documents</th>
              {customColumns.map(col => (
                <th key={col.id}>{col.name}</th>
              ))}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {/* Input Row */}
            <tr className="input-row">
              <td>
                <input
                  type="text"
                  placeholder="Project name"
                  value={newProject.name}
                  onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                  style={{ backgroundColor: inputRowColors.name, border: '1px solid #e5e7eb', color: '#0f172a', padding: '4px 6px', borderRadius: '4px' }}
                />
              </td>
              <td>
                <input
                  list="assignedDatalist"
                  placeholder="Department"
                  value={newProject.assigned}
                  onChange={(e) => setNewProject({ ...newProject, assigned: e.target.value })}
                  style={{ backgroundColor: inputRowColors.assigned, border: '1px solid #e5e7eb', color: '#0f172a', padding: '4px 6px', borderRadius: '4px', width: '100%' }}
                />
                <datalist id="assignedDatalist">
                  {users.map((user, idx) => (
                    <option key={idx} value={user} />
                  ))}
                </datalist>
              </td>
              <td>
                <input
                  type="date"
                  value={newProject.start}
                  onChange={(e) => setNewProject({ ...newProject, start: e.target.value })}
                  style={{ backgroundColor: inputRowColors.start, border: '1px solid #e5e7eb', color: '#0f172a', padding: '4px 6px', borderRadius: '4px', width: '100%' }}
                />
              </td>
              <td>
                <input
                  type="date"
                  value={newProject.end}
                  onChange={(e) => setNewProject({ ...newProject, end: e.target.value })}
                  style={{ backgroundColor: inputRowColors.end, border: '1px solid #e5e7eb', color: '#0f172a', padding: '4px 6px', borderRadius: '4px', width: '100%' }}
                />
              </td>
              <td>
                <select
                  value={newProject.status}
                  onChange={(e) => setNewProject({ ...newProject, status: e.target.value })}
                  style={{ backgroundColor: inputRowColors.status, border: '1px solid #e5e7eb', color: '#0f172a', padding: '4px 6px', borderRadius: '4px', width: '100%' }}
                >
                  <option>Active</option>
                  <option>Planning</option>
                  <option>Complete</option>
                  <option>On Hold</option>
                </select>
              </td>
              <td>
                <label style={{ cursor: 'pointer', fontSize: '12px', color: '#6b7280' }}>
                  📎 Upload
                  <input
                    type="file"
                    accept=".pdf,.ppt,.pptx"
                    style={{ display: 'none' }}
                    disabled
                  />
                </label>
              </td>
              {customColumns.map(col => (
                <td key={col.id}>
                  <input type="text" placeholder="-" disabled style={{ opacity: 0.3 }} />
                </td>
              ))}
              <td>
                <button onClick={handleAddProject}>Add</button>
              </td>
            </tr>

            {/* Project Rows */}
            {projects.map((project) => (
              <React.Fragment key={project.id}>
                {/* Main Project Row */}
                <tr className="main-project-row">
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {(project.subActivities && project.subActivities.length > 0) && (
                        <button
                          onClick={() => toggleExpand(project.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#9ca3af',
                            cursor: 'pointer',
                            padding: '2px',
                            fontSize: '12px',
                            minWidth: '20px'
                          }}
                        >
                          {expandedProjects.has(project.id) ? '▼' : '▶'}
                        </button>
                      )}
                      {(!project.subActivities || project.subActivities.length === 0) && (
                        <span style={{ minWidth: '20px', display: 'inline-block' }}></span>
                      )}
                      <input
                        type="text"
                        value={project.name}
                        onChange={(e) => {
                          setProjects(projects.map(p => 
                            p.id === project.id ? { ...p, name: e.target.value } : p
                          ));
                        }}
                        style={{
                          flex: 1,
                          fontWeight: 'bold',
                          padding: '4px 6px',
                          fontSize: '14px',
                          backgroundColor: getLightColorById(project.id, 'name'),
                          border: '1px solid #e5e7eb',
                          color: '#0f172a',
                          borderRadius: '4px'
                        }}
                      />
                      {project.subActivities && project.subActivities.length > 0 && (
                        <span style={{ fontSize: '11px', color: '#6b7280' }}>
                          ({project.subActivities.length})
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <input
                      list="assignedDatalist"
                      value={project.assigned}
                      onChange={(e) => {
                        setProjects(projects.map(p => 
                          p.id === project.id ? { ...p, assigned: e.target.value } : p
                        ));
                      }}
                      style={{ width: '100%', padding: '4px 6px', backgroundColor: getLightColorById(project.id, 'assigned'), border: '1px solid #e5e7eb', color: '#0f172a', borderRadius: '4px' }}
                    />
                  </td>
                  <td>
                    <input
                      type="date"
                      value={project.start || ''}
                      onChange={(e) => {
                        setProjects(projects.map(p => 
                          p.id === project.id ? { ...p, start: e.target.value } : p
                        ));
                      }}
                      style={{ width: '100%', padding: '4px 6px', backgroundColor: getLightColorById(project.id, 'start'), border: '1px solid #e5e7eb', color: '#0f172a', borderRadius: '4px' }}
                    />
                  </td>
                  <td>
                    <input
                      type="date"
                      value={project.end || ''}
                      onChange={(e) => {
                        setProjects(projects.map(p => 
                          p.id === project.id ? { ...p, end: e.target.value } : p
                        ));
                      }}
                      style={{ width: '100%', padding: '4px 6px', backgroundColor: getLightColorById(project.id, 'end'), border: '1px solid #e5e7eb', color: '#0f172a', borderRadius: '4px' }}
                    />
                  </td>
                  <td>
                    <select
                      value={project.status}
                      onChange={(e) => {
                        setProjects(projects.map(p => 
                          p.id === project.id ? { ...p, status: e.target.value } : p
                        ));
                      }}
                      style={{ width: '100%', padding: '4px 6px', backgroundColor: getLightColorById(project.id, 'status'), border: '1px solid #e5e7eb', color: '#0f172a', borderRadius: '4px' }}
                    >
                      <option>Active</option>
                      <option>Planning</option>
                      <option>Complete</option>
                      <option>On Hold</option>
                    </select>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {addingUrlToProjectId === project.id ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '6px', background: '#f9fafb', borderRadius: '4px' }}>
                          <input
                            type="text"
                            placeholder="SharePoint/OneDrive URL or iframe code"
                            value={sharePointUrlInput}
                            onChange={(e) => setSharePointUrlInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddSharePointUrl(project.id)}
                            style={{ fontSize: '10px', padding: '4px', borderRadius: '3px', border: '1px solid #d1d5db' }}
                            autoFocus
                          />
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button
                              onClick={() => handleAddSharePointUrl(project.id)}
                              style={{ fontSize: '10px', padding: '3px 6px', flex: 1 }}
                            >
                              Add
                            </button>
                            <button
                              onClick={() => { setAddingUrlToProjectId(null); setSharePointUrlInput(''); }}
                              className="secondary"
                              style={{ fontSize: '10px', padding: '3px 6px', flex: 1 }}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setAddingUrlToProjectId(project.id)}
                          style={{ fontSize: '11px', color: '#3b82f6', padding: '4px 8px', borderRadius: '4px', background: '#f3f4f6', textAlign: 'center', transition: 'all 0.2s', border: 'none', cursor: 'pointer' }}
                        >
                          🔗 Add Link
                        </button>
                      )}
                      {project.documents && project.documents.length > 0 && (
                        <div style={{ fontSize: '10px', maxHeight: '120px', overflowY: 'auto' }}>
                          {project.documents.map(doc => (
                            <div key={doc.id} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '4px', background: '#f9fafb', borderRadius: '4px', marginBottom: '4px', justifyContent: 'space-between' }}>
                              <span 
                                title={doc.name} 
                                onClick={() => onDocumentClick && onDocumentClick(doc)}
                                style={{ 
                                  flex: 1, 
                                  overflow: 'hidden', 
                                  textOverflow: 'ellipsis', 
                                  whiteSpace: 'nowrap', 
                                  cursor: 'pointer',
                                  color: '#3b82f6',
                                  transition: 'color 0.2s'
                                }}
                                onMouseEnter={(e) => e.target.style.color = '#2563eb'}
                                onMouseLeave={(e) => e.target.style.color = '#3b82f6'}
                              >
                                {doc.isSharePointUrl ? '🔗' : getDocumentIcon(doc.type)} {doc.name.substring(0, 15)}
                              </span>
                              {docConversions?.[doc.id]?.status === 'converting' && (
                                <span style={{ fontSize: '10px', color: '#6b7280' }}>Converting…</span>
                              )}
                              {doc.convertedPdfData && (
                                <span title="Converted to PDF" style={{ fontSize: '10px', color: '#10b981' }}>PDF</span>
                              )}
                              <button
                                onClick={() => handleDeleteDocument(project.id, doc.id)}
                                style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '0', fontSize: '12px' }}
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>
                  {customColumns.map(col => (
                    <td key={col.id}>
                      <input
                        type="text"
                        value={project.customData?.[col.id] || ''}
                        onChange={(e) => handleCustomDataChange(project.id, col.id, e.target.value)}
                        style={{ width: '100%' }}
                      />
                    </td>
                  ))}
                  <td>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button
                        style={{ padding: '4px 8px', fontSize: '11px', background: '#065f46' }}
                        onClick={() => setAddingSubTo(project.id)}
                      >
                        + Sub
                      </button>
                      <button
                        className="delete-row-btn"
                        onClick={() => handleDeleteProject(project.id)}
                      >
                        Del
                      </button>
                    </div>
                  </td>
                </tr>

                {/* Sub-activity Input Row */}
                {addingSubTo === project.id && (
                  <tr className="sub-activity-input-row">
                    <td colSpan={7 + customColumns.length} style={{ padding: '8px', background: '#f9fafb' }}>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center', paddingLeft: '30px' }}>
                        <input
                          type="text"
                          placeholder="Sub-activity name"
                          value={newSubActivity.name}
                          onChange={(e) => setNewSubActivity({ ...newSubActivity, name: e.target.value })}
                          style={{ flex: '1', minWidth: '120px', backgroundColor: subActivityRowColors.name, border: '1px solid #e5e7eb', color: '#0f172a', padding: '4px 6px', borderRadius: '4px' }}
                        />
                        <input
                          list="assignedDatalist"
                          placeholder="Assigned"
                          value={newSubActivity.assigned}
                          onChange={(e) => setNewSubActivity({ ...newSubActivity, assigned: e.target.value })}
                          style={{ width: '120px', backgroundColor: subActivityRowColors.assigned, border: '1px solid #e5e7eb', color: '#0f172a', padding: '4px 6px', borderRadius: '4px' }}
                        />
                        <input
                          type="date"
                          value={newSubActivity.start}
                          onChange={(e) => setNewSubActivity({ ...newSubActivity, start: e.target.value })}
                          style={{ width: '130px', backgroundColor: subActivityRowColors.start, border: '1px solid #e5e7eb', color: '#0f172a', padding: '4px 6px', borderRadius: '4px' }}
                        />
                        <input
                          type="date"
                          value={newSubActivity.end}
                          onChange={(e) => setNewSubActivity({ ...newSubActivity, end: e.target.value })}
                          style={{ width: '130px', backgroundColor: subActivityRowColors.end, border: '1px solid #e5e7eb', color: '#0f172a', padding: '4px 6px', borderRadius: '4px' }}
                        />
                        <select
                          value={newSubActivity.status}
                          onChange={(e) => setNewSubActivity({ ...newSubActivity, status: e.target.value })}
                          style={{ width: '100px', backgroundColor: subActivityRowColors.status, border: '1px solid #e5e7eb', color: '#0f172a', padding: '4px 6px', borderRadius: '4px' }}
                        >
                          <option>Active</option>
                          <option>Planning</option>
                          <option>Complete</option>
                          <option>On Hold</option>
                        </select>
                        <button onClick={() => handleAddSubActivity(project.id)} style={{ padding: '6px 10px' }}>
                          Add
                        </button>
                        <button onClick={() => setAddingSubTo(null)} className="secondary" style={{ padding: '6px 10px' }}>
                          Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                )}

                {/* Sub-activity Rows */}
                {expandedProjects.has(project.id) && project.subActivities?.map((sub) => (
                  <React.Fragment key={sub.id}>
                    <tr className="sub-activity-row">
                      <td style={{ paddingLeft: '40px', fontSize: '13px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          {(sub.subActivities?.length > 0) && (
                            <button
                              onClick={() => toggleSubActivityExpand(sub.id)}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: '#9ca3af',
                                cursor: 'pointer',
                                padding: '2px',
                                fontSize: '10px'
                              }}
                            >
                              {expandedSubActivities.has(sub.id) ? '▼' : '▶'}
                            </button>
                          )}
                          <span>└─</span>
                          <input
                            type="text"
                            value={sub.name}
                            onChange={(e) => handleUpdateSubActivity(project.id, sub.id, 'name', e.target.value)}
                            style={{ flex: 1, padding: '2px 4px', fontSize: '12px', backgroundColor: getLightColorById(sub.id, 'name'), border: '1px solid #e5e7eb', color: '#0f172a', borderRadius: '3px' }}
                          />
                          {sub.subActivities?.length > 0 && (
                            <span style={{ fontSize: '10px', color: '#6b7280' }}>
                              ({sub.subActivities.length})
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ fontSize: '13px' }}>
                        <input
                          list="assignedDatalist"
                          value={sub.assigned}
                          onChange={(e) => handleUpdateSubActivity(project.id, sub.id, 'assigned', e.target.value)}
                          style={{ width: '100%', padding: '2px 4px', fontSize: '12px', backgroundColor: getLightColorById(sub.id, 'assigned'), border: '1px solid #e5e7eb', color: '#0f172a', borderRadius: '3px' }}
                        />
                      </td>
                      <td style={{ fontSize: '13px' }}>
                        <input
                          type="date"
                          value={sub.start || ''}
                          onChange={(e) => handleUpdateSubActivity(project.id, sub.id, 'start', e.target.value)}
                          style={{ width: '100%', padding: '2px 4px', fontSize: '12px', backgroundColor: getLightColorById(sub.id, 'start'), border: '1px solid #e5e7eb', color: '#0f172a', borderRadius: '3px' }}
                        />
                      </td>
                      <td style={{ fontSize: '13px' }}>
                        <input
                          type="date"
                          value={sub.end || ''}
                          onChange={(e) => handleUpdateSubActivity(project.id, sub.id, 'end', e.target.value)}
                          style={{ width: '100%', padding: '2px 4px', fontSize: '12px', backgroundColor: getLightColorById(sub.id, 'end'), border: '1px solid #e5e7eb', color: '#0f172a', borderRadius: '3px' }}
                        />
                      </td>
                      <td style={{ fontSize: '13px' }}>
                        <select
                          value={sub.status}
                          onChange={(e) => handleUpdateSubActivity(project.id, sub.id, 'status', e.target.value)}
                          style={{ width: '100%', padding: '2px 4px', fontSize: '12px', backgroundColor: getLightColorById(sub.id, 'status'), border: '1px solid #e5e7eb', color: '#0f172a', borderRadius: '3px' }}
                        >
                          <option>Active</option>
                          <option>Planning</option>
                          <option>Complete</option>
                          <option>On Hold</option>
                        </select>
                      </td>
                      <td style={{ fontSize: '13px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {addingUrlToSubActivityId === sub.id ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', padding: '4px', background: '#0a0f1a', borderRadius: '3px' }}>
                              <input
                                type="text"
                                placeholder="SharePoint/OneDrive URL"
                                value={subActivityUrlInput}
                                onChange={(e) => setSubActivityUrlInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleAddSubActivityUrl(project.id, sub.id)}
                                style={{ fontSize: '9px', padding: '3px', borderRadius: '2px', border: '1px solid #374151' }}
                                autoFocus
                              />
                              <div style={{ display: 'flex', gap: '3px' }}>
                                <button
                                  onClick={() => handleAddSubActivityUrl(project.id, sub.id)}
                                  style={{ fontSize: '9px', padding: '2px 4px', flex: 1 }}
                                >
                                  Add
                                </button>
                                <button
                                  onClick={() => { setAddingUrlToSubActivityId(null); setSubActivityUrlInput(''); }}
                                  className="secondary"
                                  style={{ fontSize: '9px', padding: '2px 4px', flex: 1 }}
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              onClick={() => setAddingUrlToSubActivityId(sub.id)}
                              style={{ fontSize: '9px', color: '#3b82f6', padding: '3px 6px', borderRadius: '3px', background: '#0a0f1a', border: '1px solid #374151', cursor: 'pointer' }}
                            >
                              🔗 Link
                            </button>
                          )}
                          {sub.documents && sub.documents.length > 0 && (
                            <div style={{ fontSize: '9px', maxHeight: '80px', overflowY: 'auto' }}>
                              {sub.documents.map(doc => (
                                <div key={doc.id} style={{ display: 'flex', alignItems: 'center', gap: '2px', padding: '2px', background: '#0a0f1a', borderRadius: '2px', marginBottom: '2px' }}>
                                  <span 
                                    title={doc.name}
                                    onClick={() => onDocumentClick && onDocumentClick(doc)}
                                    style={{ 
                                      flex: 1, 
                                      overflow: 'hidden', 
                                      textOverflow: 'ellipsis', 
                                      whiteSpace: 'nowrap', 
                                      cursor: 'pointer',
                                      color: '#60a5fa',
                                      fontSize: '9px'
                                    }}
                                  >
                                    🔗 {doc.name.substring(0, 12)}
                                  </span>
                                  <button
                                    onClick={() => handleDeleteSubActivityDocument(project.id, sub.id, doc.id)}
                                    style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '0', fontSize: '10px' }}
                                  >
                                    ✕
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                      {customColumns.map(col => (
                        <td key={col.id} style={{ fontSize: '13px' }}>
                          <input
                            type="text"
                            value={sub.customData?.[col.id] || ''}
                            onChange={(e) => handleCustomDataChange(project.id, col.id, e.target.value, true, sub.id)}
                            style={{ width: '100%', padding: '2px 4px', fontSize: '12px' }}
                          />
                        </td>
                      ))}
                      <td>
                        <button
                          className="delete-row-btn"
                          onClick={() => handleDeleteSubActivity(project.id, sub.id)}
                          style={{ fontSize: '11px', padding: '3px 6px' }}
                        >
                          Del
                        </button>
                      </td>
                    </tr>

                    {/* Nested Sub-activity Rows (Subsets) */}
                    {expandedSubActivities.has(sub.id) && sub.subActivities?.map((nestedSub) => (
                      <tr key={nestedSub.id} className="nested-sub-activity-row">
                        <td style={{ paddingLeft: '60px', fontSize: '12px', color: '#9ca3af' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <span>└─</span>
                            <input
                              type="text"
                              value={nestedSub.name}
                              onChange={(e) => {
                                setProjects(projects.map(p => {
                                  if (p.id === project.id) {
                                    const subActivities = (p.subActivities || []).map(s => {
                                      if (s.id === sub.id) {
                                        const nestedSubActivities = (s.subActivities || []).map(ns =>
                                          ns.id === nestedSub.id ? { ...ns, name: e.target.value } : ns
                                        );
                                        return { ...s, subActivities: nestedSubActivities };
                                      }
                                      return s;
                                    });
                                    return { ...p, subActivities };
                                  }
                                  return p;
                                }));
                              }}
                              style={{ flex: 1, padding: '2px 4px', fontSize: '11px', backgroundColor: getLightColorById(nestedSub.id, 'name'), border: '1px solid #e5e7eb', color: '#0f172a', borderRadius: '3px' }}
                            />
                          </div>
                        </td>
                        <td style={{ fontSize: '12px' }}>
                          <input
                            list="assignedDatalist"
                            value={nestedSub.assigned}
                            onChange={(e) => {
                              setProjects(projects.map(p => {
                                if (p.id === project.id) {
                                  const subActivities = (p.subActivities || []).map(s => {
                                    if (s.id === sub.id) {
                                      const nestedSubActivities = (s.subActivities || []).map(ns =>
                                        ns.id === nestedSub.id ? { ...ns, assigned: e.target.value } : ns
                                      );
                                      return { ...s, subActivities: nestedSubActivities };
                                    }
                                    return s;
                                  });
                                  return { ...p, subActivities };
                                }
                                return p;
                              }));
                            }}
                            style={{ width: '100%', padding: '2px 4px', fontSize: '11px', backgroundColor: getLightColorById(nestedSub.id, 'assigned'), border: '1px solid #e5e7eb', color: '#0f172a', borderRadius: '3px' }}
                          />
                        </td>
                        <td style={{ fontSize: '12px' }}>
                          <input
                            type="date"
                            value={nestedSub.start || ''}
                            onChange={(e) => {
                              setProjects(projects.map(p => {
                                if (p.id === project.id) {
                                  const subActivities = (p.subActivities || []).map(s => {
                                    if (s.id === sub.id) {
                                      const nestedSubActivities = (s.subActivities || []).map(ns =>
                                        ns.id === nestedSub.id ? { ...ns, start: e.target.value } : ns
                                      );
                                      return { ...s, subActivities: nestedSubActivities };
                                    }
                                    return s;
                                  });
                                  return { ...p, subActivities };
                                }
                                return p;
                              }));
                            }}
                            style={{ width: '100%', padding: '2px 4px', fontSize: '11px', backgroundColor: getLightColorById(nestedSub.id, 'start'), border: '1px solid #e5e7eb', color: '#0f172a', borderRadius: '3px' }}
                          />
                        </td>
                        <td style={{ fontSize: '12px' }}>
                          <input
                            type="date"
                            value={nestedSub.end || ''}
                            onChange={(e) => {
                              setProjects(projects.map(p => {
                                if (p.id === project.id) {
                                  const subActivities = (p.subActivities || []).map(s => {
                                    if (s.id === sub.id) {
                                      const nestedSubActivities = (s.subActivities || []).map(ns =>
                                        ns.id === nestedSub.id ? { ...ns, end: e.target.value } : ns
                                      );
                                      return { ...s, subActivities: nestedSubActivities };
                                    }
                                    return s;
                                  });
                                  return { ...p, subActivities };
                                }
                                return p;
                              }));
                            }}
                            style={{ width: '100%', padding: '2px 4px', fontSize: '11px', backgroundColor: getLightColorById(nestedSub.id, 'end'), border: '1px solid #e5e7eb', color: '#0f172a', borderRadius: '3px' }}
                          />
                        </td>
                        <td style={{ fontSize: '12px' }}>
                          <select
                            value={nestedSub.status}
                            onChange={(e) => {
                              setProjects(projects.map(p => {
                                if (p.id === project.id) {
                                  const subActivities = (p.subActivities || []).map(s => {
                                    if (s.id === sub.id) {
                                      const nestedSubActivities = (s.subActivities || []).map(ns =>
                                        ns.id === nestedSub.id ? { ...ns, status: e.target.value } : ns
                                      );
                                      return { ...s, subActivities: nestedSubActivities };
                                    }
                                    return s;
                                  });
                                  return { ...p, subActivities };
                                }
                                return p;
                              }));
                            }}
                            style={{ width: '100%', padding: '2px 4px', fontSize: '11px', backgroundColor: getLightColorById(nestedSub.id, 'status'), border: '1px solid #e5e7eb', color: '#0f172a', borderRadius: '3px' }}
                          >
                            <option>Active</option>
                            <option>Planning</option>
                            <option>Complete</option>
                            <option>On Hold</option>
                          </select>
                        </td>
                        <td style={{ fontSize: '12px' }}>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={nestedSub.percent}
                            onChange={(e) => {
                              setProjects(projects.map(p => {
                                if (p.id === project.id) {
                                  const subActivities = (p.subActivities || []).map(s => {
                                    if (s.id === sub.id) {
                                      const nestedSubActivities = (s.subActivities || []).map(ns =>
                                        ns.id === nestedSub.id ? { ...ns, percent: parseInt(e.target.value) || 0 } : ns
                                      );
                                      return { ...s, subActivities: nestedSubActivities };
                                    }
                                    return s;
                                  });
                                  return { ...p, subActivities };
                                }
                                return p;
                              }));
                            }}
                            style={{ width: '50px', padding: '2px 4px', fontSize: '11px' }}
                          />
                          %
                        </td>
                        {customColumns.map(col => (
                          <td key={col.id} style={{ fontSize: '12px' }}>
                            <input
                              type="text"
                              value={nestedSub.customData?.[col.id] || ''}
                              onChange={(e) => {
                                setProjects(projects.map(p => {
                                  if (p.id === project.id) {
                                    const subActivities = (p.subActivities || []).map(s => {
                                      if (s.id === sub.id) {
                                        const nestedSubActivities = (s.subActivities || []).map(ns => {
                                          if (ns.id === nestedSub.id) {
                                            return {
                                              ...ns,
                                              customData: { ...ns.customData, [col.id]: e.target.value }
                                            };
                                          }
                                          return ns;
                                        });
                                        return { ...s, subActivities: nestedSubActivities };
                                      }
                                      return s;
                                    });
                                    return { ...p, subActivities };
                                  }
                                  return p;
                                }));
                              }}
                              style={{ width: '100%', padding: '2px 4px', fontSize: '11px' }}
                            />
                          </td>
                        ))}
                        <td>
                          <button
                            className="delete-row-btn"
                            onClick={() => {
                              setProjects(projects.map(p => {
                                if (p.id === project.id) {
                                  const subActivities = (p.subActivities || []).map(s => {
                                    if (s.id === sub.id) {
                                      return {
                                        ...s,
                                        subActivities: (s.subActivities || []).filter(ns => ns.id !== nestedSub.id)
                                      };
                                    }
                                    return s;
                                  });
                                  return { ...p, subActivities };
                                }
                                return p;
                              }));
                            }}
                            style={{ fontSize: '10px', padding: '2px 4px' }}
                          >
                            Del
                          </button>
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ProjectTracker;
