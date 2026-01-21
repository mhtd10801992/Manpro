import React, { useEffect, useRef, useState } from 'react';
import Gantt from 'frappe-gantt';
import 'frappe-gantt/dist/frappe-gantt.css';
import ganttService from '../services/ganttService';

function GanttPanel({ projects }) {
  const scrollContainerRef = useRef(null);
  const ganttContainerRef = useRef(null);
  const ganttInstanceRef = useRef(null);
  const [viewMode, setViewMode] = useState('Day');
  const [error, setError] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Handle fit to view
  const handleFitToView = () => {
    if (!ganttContainerRef.current || !scrollContainerRef.current) return;

    const svg = ganttContainerRef.current.querySelector('svg');
    if (!svg) return;

    const containerHeight = scrollContainerRef.current.clientHeight;
    const svgHeight = svg.getBBox().height;
    
    if (svgHeight > 0) {
      const scale = Math.min(1, containerHeight / (svgHeight + 40));
      setZoom(scale);
    }
  };

  // Handle wheel zoom
  const handleWheelZoom = (e) => {
    if (e.altKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      setZoom(prev => Math.max(0.3, Math.min(2, prev * delta)));
    }
  };

  // Initialize and update Gantt chart when projects change
  useEffect(() => {
    if (!ganttContainerRef.current || !projects || projects.length === 0) {
      return;
    }

    try {
      // Prepare tasks from projects
      const tasks = ganttService.prepareGanttTasks(projects);
      
      if (!tasks || tasks.length === 0) {
        setError('No tasks available to display');
        return;
      }

      // Clear previous instance
      if (ganttInstanceRef.current) {
        ganttContainerRef.current.innerHTML = '';
      }

      // Create new Gantt instance
      ganttInstanceRef.current = new Gantt(ganttContainerRef.current, tasks, {
        view_mode: viewMode,
        date_format: 'YYYY-MM-DD',
        bar_height: 24,
        bar_corner_radius: 4,
        padding: 18,
        custom_popup_html: (task) => {
          return `
            <div style="padding: 8px 12px; background: white; border-radius: 6px; box-shadow: 0 2px 8px rgba(0,0,0,0.15);">
              <div style="font-weight: 600; color: #1f2937; margin-bottom: 4px;">${task.name}</div>
              <div style="font-size: 12px; color: #6b7280;">${task.start} → ${task.end}</div>
              <div style="font-size: 12px; color: #6b7280; margin-top: 2px;">Progress: ${task.progress}%</div>
            </div>
          `;
        },
        on_click: (task) => {
          console.log('Task clicked:', task.name);
        },
        on_date_change: (task, start, end) => {
          console.log('Date changed:', task.name, start, end);
        }
      });

      setError(null);
      setZoom(1);
    } catch (err) {
      console.error('Gantt render error:', err);
      setError('Failed to render chart: ' + err.message);
    }
  }, [projects, viewMode]);

  // Apply zoom transform to SVG
  useEffect(() => {
    const svg = ganttContainerRef.current?.querySelector('svg');
    if (svg) {
      svg.style.transform = `scale(${zoom})`;
      svg.style.transformOrigin = 'top left';
      svg.style.transition = 'transform 0.1s ease';
    }
  }, [zoom]);


  return (
    <div style={{
      border: '1px solid #e5e7eb',
      borderRadius: '8px',
      background: '#ffffff',
      margin: '12px',
      display: 'flex',
      flexDirection: 'column',
      height: isCollapsed ? 'auto' : '500px',
      maxHeight: isCollapsed ? 'auto' : '80vh',
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
      transition: 'all 0.3s ease'
    }}>
      {/* Header Controls */}
      <div style={{ 
        padding: '12px 16px',
        borderBottom: isCollapsed ? 'none' : '1px solid #e5e7eb',
        display: 'flex',
        gap: '8px',
        alignItems: 'center',
        flexShrink: 0,
        background: '#ffffff',
        justifyContent: 'space-between'
      }}>
        <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#1f2937' }}>
            Gantt Chart
          </h3>
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            title={isCollapsed ? 'Expand chart' : 'Collapse chart'}
            style={{
              background: isCollapsed ? '#eff6ff' : '#f3f4f6',
              border: '1px solid ' + (isCollapsed ? '#3b82f6' : '#d1d5db'),
              borderRadius: '6px',
              padding: '4px 10px',
              cursor: 'pointer',
              fontSize: '12px',
              color: isCollapsed ? '#3b82f6' : '#6b7280',
              fontWeight: 500,
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.target.style.background = isCollapsed ? '#dbeafe' : '#e5e7eb';
            }}
            onMouseLeave={(e) => {
              e.target.style.background = isCollapsed ? '#eff6ff' : '#f3f4f6';
            }}
          >
            {isCollapsed ? '▶ Expand' : '▼ Collapse'}
          </button>
        </div>
        
        {!isCollapsed && (
          <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
            {['Day', 'Week', 'Month'].map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                style={{
                  padding: '6px 12px',
                  fontSize: '13px',
                  borderRadius: '6px',
                  border: viewMode === mode ? '1px solid #3b82f6' : '1px solid #d1d5db',
                  background: viewMode === mode ? '#eff6ff' : '#ffffff',
                  color: viewMode === mode ? '#3b82f6' : '#6b7280',
                  cursor: 'pointer',
                  fontWeight: viewMode === mode ? 600 : 400,
                  transition: 'all 0.2s'
                }}
              >
                {mode}
              </button>
            ))}

            <button
              onClick={handleFitToView}
              title="Fit entire chart to viewport"
              style={{
                padding: '6px 12px',
                fontSize: '13px',
                borderRadius: '6px',
                border: '1px solid #10b981',
                background: '#ecfdf5',
                color: '#10b981',
                cursor: 'pointer',
                fontWeight: 500,
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = '#d1fae5';
                e.target.style.borderColor = '#059669';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = '#ecfdf5';
                e.target.style.borderColor = '#10b981';
              }}
            >
              ⛶ Fit
            </button>
          </div>
        )}
      </div>

      {isCollapsed ? (
        <div style={{ padding: '16px', textAlign: 'center', color: '#6b7280', fontSize: '14px' }}>
          <p style={{ margin: 0 }}>Chart collapsed • {projects?.length || 0} project(s)</p>
        </div>
      ) : (
        <div 
          ref={scrollContainerRef}
          style={{
            flex: 1,
            overflow: 'auto',
            padding: '16px',
            background: '#f9fafb'
          }}
          onWheel={handleWheelZoom}
        >
          {/* Error Message */}
          {error && (
            <div style={{
              padding: '12px',
              borderRadius: '6px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              fontSize: '13px',
              marginBottom: '12px'
            }}>
              {error}
            </div>
          )}

          {/* No Projects Message */}
          {(!projects || projects.length === 0) && (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '300px',
              color: '#6b7280',
              fontSize: '14px',
              textAlign: 'center'
            }}>
              <div style={{ marginBottom: '8px', fontSize: '32px' }}>📊</div>
              <div style={{ fontWeight: 600, marginBottom: '4px' }}>No projects found</div>
              <div style={{ fontSize: '12px', opacity: 0.7 }}>
                Add projects in the Project Tracker to see the timeline
              </div>
            </div>
          )}

          <div 
            ref={ganttContainerRef}
            style={{
              minWidth: 'max-content',
              minHeight: 'max-content'
            }}
          />
        </div>
      )}
    </div>
  );
}

export default GanttPanel;
