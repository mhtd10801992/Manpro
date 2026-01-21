import React, { useEffect, useRef, useState } from 'react';
import Gantt from 'frappe-gantt';
import 'frappe-gantt/dist/frappe-gantt.css';
import defectService from '../services/defectService';
import './DefectTrendPanel.css';

function DefectTrendPanel({ collapsed, setCollapsed, isEmbedded = false }) {
  const ganttRef = useRef(null);
  const ganttInstanceRef = useRef(null);
  const [height, setHeight] = useState(300);
  const [viewMode, setViewMode] = useState('Day');
  const [defects, setDefects] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [fileInfo, setFileInfo] = useState(null);
  const isDragging = useRef(false);
  const panelRef = useRef(null);
  const fileInputRef = useRef(null);

  // Handle file drag and drop
  useEffect(() => {
    const handleDragOver = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (panelRef.current) {
        panelRef.current.classList.add('drag-over');
      }
    };

    const handleDragLeave = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (panelRef.current) {
        panelRef.current.classList.remove('drag-over');
      }
    };

    const handleDrop = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (panelRef.current) {
        panelRef.current.classList.remove('drag-over');
      }

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        handleFileUpload(files[0]);
      }
    };

    const panel = panelRef.current;
    if (panel && !collapsed) {
      panel.addEventListener('dragover', handleDragOver);
      panel.addEventListener('dragleave', handleDragLeave);
      panel.addEventListener('drop', handleDrop);

      return () => {
        panel.removeEventListener('dragover', handleDragOver);
        panel.removeEventListener('dragleave', handleDragLeave);
        panel.removeEventListener('drop', handleDrop);
      };
    }
  }, [collapsed]);

  // Handle resize
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isDragging.current) return;
      
      const newHeight = e.clientY - 75;
      
      if (newHeight >= 100 && newHeight <= 600) {
        setHeight(newHeight);
      }
    };

    const handleMouseUp = () => {
      isDragging.current = false;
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

  // Handle file upload
  const handleFileUpload = async (file) => {
    setLoading(true);
    setError(null);

    try {
      const parsedDefects = await defectService.parseFile(file);
      setDefects(parsedDefects);
      
      const stats = defectService.getStatistics(parsedDefects);
      setStatistics(stats);
      
      setFileInfo({
        name: file.name,
        size: (file.size / 1024).toFixed(2),
        uploadedAt: new Date().toLocaleString()
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files.length > 0) {
      handleFileUpload(e.target.files[0]);
    }
  };

  // Render Gantt chart when defects change
  useEffect(() => {
    if (collapsed || defects.length === 0 || !ganttRef.current) {
      return;
    }

    try {
      const tasks = defectService.convertToGanttTasks(defects);

      if (ganttInstanceRef.current) {
        ganttRef.current.innerHTML = '';
      }

      ganttInstanceRef.current = new Gantt(ganttRef.current, tasks, {
        view_mode: viewMode,
        date_format: 'YYYY-MM-DD',
        bar_height: 25,
        bar_corner_radius: 2,
        padding: 15,
        custom_popup_html: function(task) {
          if (task.defect) {
            const { name, severity, status, description, time } = task.defect;
            return `
              <div class="defect-popup">
                <h4>${name}</h4>
                <p><strong>Severity:</strong> ${severity}</p>
                <p><strong>Status:</strong> ${status}</p>
                <p><strong>Time:</strong> ${time}</p>
                <p><strong>Details:</strong> ${description}</p>
              </div>
            `;
          }
          return task.name;
        }
      });
    } catch (err) {
      setError(`Error rendering Gantt: ${err.message}`);
    }
  }, [defects, viewMode, collapsed]);

  // For embedded mode (as tab in GanttPanel), render without header
  if (isEmbedded) {
    return (
      <div 
        ref={panelRef}
        style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
      >
        {/* Controls */}
        <div style={{ display: 'flex', gap: '10px', padding: '12px', borderBottom: '1px solid #e5e7eb', flexShrink: 0 }}>
          <select 
            value={viewMode} 
            onChange={(e) => setViewMode(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: '4px',
              border: '1px solid #d1d5db',
              background: 'white',
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            <option value="Day">Day</option>
            <option value="Week">Week</option>
            <option value="Month">Month</option>
          </select>
          
          <button 
            style={{
              padding: '6px 12px',
              background: '#667eea',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 500,
              transition: 'background 0.2s'
            }}
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            onMouseEnter={(e) => e.target.style.background = '#764ba2'}
            onMouseLeave={(e) => e.target.style.background = '#667eea'}
          >
            {loading ? '⏳ Processing...' : '📁 Upload File'}
          </button>
          
          <input 
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls,.xlsm"
            onChange={handleFileInputChange}
            style={{ display: 'none' }}
          />
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflow: 'auto', padding: '12px' }}>
          {/* File Info and Error Messages */}
          {error && (
            <div style={{
              padding: '10px 12px',
              background: '#fee',
              border: '1px solid #fcc',
              borderRadius: '3px',
              color: '#c00',
              marginBottom: '10px',
              fontSize: '13px'
            }}>
              <strong>Error:</strong> {error}
            </div>
          )}

          {fileInfo && (
            <div style={{
              padding: '10px 12px',
              background: '#eef',
              border: '1px solid #cce',
              borderRadius: '3px',
              color: '#006',
              marginBottom: '10px',
              fontSize: '13px'
            }}>
              <p style={{ margin: '5px 0' }}>
                <strong>File:</strong> {fileInfo.name} ({fileInfo.size} KB) - 
                <strong> Loaded:</strong> {fileInfo.uploadedAt}
              </p>
            </div>
          )}

          {/* Statistics */}
          {statistics && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: '12px',
              marginBottom: '15px'
            }}>
              <div style={{
                background: 'white',
                padding: '12px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)'
              }}>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '12px', color: '#667eea', fontWeight: 600, textTransform: 'uppercase' }}>Total</h4>
                <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#667eea', margin: '5px 0' }}>{statistics.total}</p>
              </div>

              {Object.keys(statistics.bySeverity).length > 0 && (
                <div style={{
                  background: 'white',
                  padding: '12px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)'
                }}>
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '12px', color: '#667eea', fontWeight: 600, textTransform: 'uppercase' }}>Severity</h4>
                  {Object.entries(statistics.bySeverity).map(([severity, count]) => (
                    <p key={severity} style={{ margin: '4px 0', fontSize: '13px' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '2px 6px',
                        borderRadius: '3px',
                        fontSize: '11px',
                        fontWeight: 600,
                        marginRight: '5px',
                        color: 'white',
                        background: severity === 'Critical' ? '#ff4444' : severity === 'High' ? '#ff8844' : severity === 'Medium' ? '#ffaa00' : '#88cc00'
                      }}>
                        {severity}
                      </span>: {count}
                    </p>
                  ))}
                </div>
              )}

              {Object.keys(statistics.byStatus).length > 0 && (
                <div style={{
                  background: 'white',
                  padding: '12px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)'
                }}>
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '12px', color: '#667eea', fontWeight: 600, textTransform: 'uppercase' }}>Status</h4>
                  {Object.entries(statistics.byStatus).map(([status, count]) => (
                    <p key={status} style={{ margin: '4px 0', fontSize: '13px' }}>{status}: {count}</p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Gantt Chart */}
          {defects.length > 0 ? (
            <div style={{
              background: 'white',
              border: '1px solid #ddd',
              borderRadius: '4px',
              overflow: 'hidden',
              marginTop: '10px'
            }}>
              <div style={{ height: '300px', overflow: 'auto' }}>
                <div ref={ganttRef} id="defect-gantt" />
              </div>
            </div>
          ) : (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '40px 20px',
              textAlign: 'center',
              color: '#666',
              border: '2px dashed #ddd',
              borderRadius: '4px',
              background: '#fafafa',
              minHeight: '200px'
            }}>
              <p style={{ margin: '5px 0', fontSize: '14px' }}>📊 Drag and drop your CSV or Excel file here</p>
              <p style={{ margin: '5px 0', fontSize: '14px' }}>or click the Upload button to select a file</p>
              <p style={{ fontSize: '0.9em', color: '#666', marginTop: '10px' }}>
                Supported formats: CSV, XLSX, XLS
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Standalone panel mode (original)
  return (
    <div 
      ref={panelRef}
      className={`defect-panel ${collapsed ? 'collapsed' : ''}`}
    >
      {/* Header */}
      <div className="defect-header">
        <div className="defect-title-section">
          <button 
            className="collapse-btn"
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? 'Expand' : 'Collapse'}
          >
            {collapsed ? '▶' : '▼'} Defect Trend Analysis
          </button>
        </div>
        
        {!collapsed && (
          <div className="defect-controls">
            <select 
              value={viewMode} 
              onChange={(e) => setViewMode(e.target.value)}
              className="view-mode-select"
            >
              <option value="Day">Day</option>
              <option value="Week">Week</option>
              <option value="Month">Month</option>
            </select>
            
            <button 
              className="upload-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
            >
              {loading ? 'Processing...' : '📁 Upload File'}
            </button>
            
            <input 
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls,.xlsm"
              onChange={handleFileInputChange}
              style={{ display: 'none' }}
            />
          </div>
        )}
      </div>

      {!collapsed && (
        <div className="defect-content">
          {/* File Info and Error Messages */}
          {error && (
            <div className="error-message">
              <strong>Error:</strong> {error}
            </div>
          )}

          {fileInfo && (
            <div className="file-info">
              <p>
                <strong>File:</strong> {fileInfo.name} ({fileInfo.size} KB) - 
                <strong> Loaded:</strong> {fileInfo.uploadedAt}
              </p>
            </div>
          )}

          {/* Statistics */}
          {statistics && (
            <div className="statistics-section">
              <div className="stat-card">
                <h4>Total Defects</h4>
                <p className="stat-value">{statistics.total}</p>
              </div>

              {Object.keys(statistics.bySeverity).length > 0 && (
                <div className="stat-card">
                  <h4>By Severity</h4>
                  {Object.entries(statistics.bySeverity).map(([severity, count]) => (
                    <p key={severity}>
                      <span className={`severity-badge ${severity.toLowerCase()}`}>
                        {severity}
                      </span>: {count}
                    </p>
                  ))}
                </div>
              )}

              {Object.keys(statistics.byStatus).length > 0 && (
                <div className="stat-card">
                  <h4>By Status</h4>
                  {Object.entries(statistics.byStatus).map(([status, count]) => (
                    <p key={status}>{status}: {count}</p>
                  ))}
                </div>
              )}

              {statistics.dateRange && (
                <div className="stat-card">
                  <h4>Date Range</h4>
                  <p>
                    {statistics.dateRange.start} to {statistics.dateRange.end}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Gantt Chart */}
          {defects.length > 0 ? (
            <div className="gantt-container">
              <div className="gantt-wrapper" style={{ height: `${height}px` }}>
                <div ref={ganttRef} id="defect-gantt" />
              </div>
              <div 
                className="resize-handle"
                onMouseDown={handleMouseDown}
                title="Drag to resize"
              />
            </div>
          ) : (
            <div className="upload-prompt">
              <p>📊 Drag and drop your CSV or Excel file here</p>
              <p>or click the Upload button to select a file</p>
              <p style={{ fontSize: '0.9em', color: '#666', marginTop: '10px' }}>
                Supported formats: CSV, XLSX, XLS<br/>
                Expected columns: date/Date, name/title, severity, status, etc.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default DefectTrendPanel;
