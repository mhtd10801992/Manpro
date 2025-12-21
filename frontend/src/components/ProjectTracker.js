import React, { useState, useRef, useEffect } from 'react';
import projectService from '../services/projectService';

function ProjectTracker({ projects, setProjects, users }) {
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
    
    // Reset form
    setNewProject({
      name: '',
      assigned: '',
      start: '',
      end: '',
      status: 'Active',
      percent: 0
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
      <h3>Project Tracker</h3>
      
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

      <div className="project-table-wrapper" style={{ overflowX: 'auto' }}>
        <table className="project-table">
          <thead>
            <tr>
              <th>Project</th>
              <th>Department</th>
              <th>Start</th>
              <th>End</th>
              <th>Status</th>
              <th>%</th>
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
                />
              </td>
              <td>
                <input
                  list="assignedDatalist"
                  placeholder="Department"
                  value={newProject.assigned}
                  onChange={(e) => setNewProject({ ...newProject, assigned: e.target.value })}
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
                />
              </td>
              <td>
                <input
                  type="date"
                  value={newProject.end}
                  onChange={(e) => setNewProject({ ...newProject, end: e.target.value })}
                />
              </td>
              <td>
                <select
                  value={newProject.status}
                  onChange={(e) => setNewProject({ ...newProject, status: e.target.value })}
                >
                  <option>Active</option>
                  <option>Planning</option>
                  <option>Complete</option>
                  <option>On Hold</option>
                </select>
              </td>
              <td>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={newProject.percent}
                  onChange={(e) => setNewProject({ ...newProject, percent: parseInt(e.target.value) || 0 })}
                />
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
                          background: '#1a1f2e',
                          border: '1px solid #2d3748',
                          color: '#e5e7eb',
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
                      style={{ width: '100%', padding: '4px 6px', background: '#1a1f2e', border: '1px solid #2d3748', color: '#e5e7eb' }}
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
                      style={{ width: '100%', padding: '4px 6px', background: '#1a1f2e', border: '1px solid #2d3748', color: '#e5e7eb' }}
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
                      style={{ width: '100%', padding: '4px 6px', background: '#1a1f2e', border: '1px solid #2d3748', color: '#e5e7eb' }}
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
                      style={{ width: '100%', padding: '4px 6px', background: '#1a1f2e', border: '1px solid #2d3748', color: '#e5e7eb' }}
                    >
                      <option>Active</option>
                      <option>Planning</option>
                      <option>Complete</option>
                      <option>On Hold</option>
                    </select>
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={project.percent}
                      onChange={(e) => {
                        setProjects(projects.map(p => 
                          p.id === project.id ? { ...p, percent: parseInt(e.target.value) || 0 } : p
                        ));
                      }}
                      style={{ width: '60px', padding: '4px 6px' }}
                    />
                    <span style={{ color: project.subActivities?.length > 0 ? '#10b981' : '#e5e7eb' }}>
                      %
                    </span>
                    {project.subActivities?.length > 0 && (
                      <span style={{ fontSize: '10px', color: '#6b7280', marginLeft: '4px' }}>(avg)</span>
                    )}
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
                    <td colSpan={7 + customColumns.length} style={{ padding: '8px', background: '#0a1628' }}>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center', paddingLeft: '30px' }}>
                        <input
                          type="text"
                          placeholder="Sub-activity name"
                          value={newSubActivity.name}
                          onChange={(e) => setNewSubActivity({ ...newSubActivity, name: e.target.value })}
                          style={{ flex: '1', minWidth: '120px' }}
                        />
                        <input
                          list="assignedDatalist"
                          placeholder="Assigned"
                          value={newSubActivity.assigned}
                          onChange={(e) => setNewSubActivity({ ...newSubActivity, assigned: e.target.value })}
                          style={{ width: '120px' }}
                        />
                        <input
                          type="date"
                          value={newSubActivity.start}
                          onChange={(e) => setNewSubActivity({ ...newSubActivity, start: e.target.value })}
                          style={{ width: '130px' }}
                        />
                        <input
                          type="date"
                          value={newSubActivity.end}
                          onChange={(e) => setNewSubActivity({ ...newSubActivity, end: e.target.value })}
                          style={{ width: '130px' }}
                        />
                        <select
                          value={newSubActivity.status}
                          onChange={(e) => setNewSubActivity({ ...newSubActivity, status: e.target.value })}
                          style={{ width: '100px' }}
                        >
                          <option>Active</option>
                          <option>Planning</option>
                          <option>Complete</option>
                          <option>On Hold</option>
                        </select>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={newSubActivity.percent}
                          onChange={(e) => setNewSubActivity({ ...newSubActivity, percent: parseInt(e.target.value) || 0 })}
                          style={{ width: '60px' }}
                        />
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
                            style={{ flex: 1, padding: '2px 4px', fontSize: '12px', background: '#0f1729', border: '1px solid #1f2937', color: '#e5e7eb' }}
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
                          style={{ width: '100%', padding: '2px 4px', fontSize: '12px', background: '#0f1729', border: '1px solid #1f2937', color: '#e5e7eb' }}
                        />
                      </td>
                      <td style={{ fontSize: '13px' }}>
                        <input
                          type="date"
                          value={sub.start || ''}
                          onChange={(e) => handleUpdateSubActivity(project.id, sub.id, 'start', e.target.value)}
                          style={{ width: '100%', padding: '2px 4px', fontSize: '12px', background: '#0f1729', border: '1px solid #1f2937', color: '#e5e7eb' }}
                        />
                      </td>
                      <td style={{ fontSize: '13px' }}>
                        <input
                          type="date"
                          value={sub.end || ''}
                          onChange={(e) => handleUpdateSubActivity(project.id, sub.id, 'end', e.target.value)}
                          style={{ width: '100%', padding: '2px 4px', fontSize: '12px', background: '#0f1729', border: '1px solid #1f2937', color: '#e5e7eb' }}
                        />
                      </td>
                      <td style={{ fontSize: '13px' }}>
                        <select
                          value={sub.status}
                          onChange={(e) => handleUpdateSubActivity(project.id, sub.id, 'status', e.target.value)}
                          style={{ width: '100%', padding: '2px 4px', fontSize: '12px', background: '#0f1729', border: '1px solid #1f2937', color: '#e5e7eb' }}
                        >
                          <option>Active</option>
                          <option>Planning</option>
                          <option>Complete</option>
                          <option>On Hold</option>
                        </select>
                      </td>
                      <td style={{ fontSize: '13px' }}>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={sub.percent}
                          onChange={(e) => handleUpdateSubActivity(project.id, sub.id, 'percent', parseInt(e.target.value) || 0)}
                          style={{ width: '50px', padding: '2px 4px', fontSize: '12px' }}
                        />
                        %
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
                              style={{ flex: 1, padding: '2px 4px', fontSize: '11px', background: '#0a0f1a', border: '1px solid #1f2937', color: '#9ca3af' }}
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
                            style={{ width: '100%', padding: '2px 4px', fontSize: '11px', background: '#0a0f1a', border: '1px solid #1f2937', color: '#9ca3af' }}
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
                            style={{ width: '100%', padding: '2px 4px', fontSize: '11px', background: '#0a0f1a', border: '1px solid #1f2937', color: '#9ca3af' }}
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
                            style={{ width: '100%', padding: '2px 4px', fontSize: '11px', background: '#0a0f1a', border: '1px solid #1f2937', color: '#9ca3af' }}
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
                            style={{ width: '100%', padding: '2px 4px', fontSize: '11px', background: '#0a0f1a', border: '1px solid #1f2937', color: '#9ca3af' }}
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
