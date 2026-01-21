import React, { useEffect, useRef, useState } from 'react';
import Gantt from 'frappe-gantt';
import 'frappe-gantt/dist/frappe-gantt.css';
import ganttService from '../services/ganttService';

function GanttPanel({ projects }) {
  const ganttRef = useRef(null);
  const ganttInstanceRef = useRef(null);
  const [viewMode, setViewMode] = useState('Day');
  const [error, setError] = useState(null);

  // Initialize and update Gantt chart when projects change
  useEffect(() => {
    if (!ganttRef.current || !projects || projects.length === 0) {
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
        ganttRef.current.innerHTML = '';
      }

      // Create new Gantt instance
      ganttInstanceRef.current = new Gantt(ganttRef.current, tasks, {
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
    } catch (err) {
      console.error('Gantt render error:', err);
      setError('Failed to render chart: ' + err.message);
    }
  }, [projects, viewMode]);

  return (
    <div 
      ref={ganttRef}
      style={{
        border: '1px solid #e5e7eb',
        borderRadius: '8px',
        background: '#ffffff',
        padding: '16px',
        margin: '12px',
        minHeight: '400px',
        overflow: 'auto',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)'
      }}
    >
      {/* Header Controls */}
      <div style={{ 
        marginBottom: '12px', 
        paddingBottom: '12px', 
        borderBottom: '1px solid #e5e7eb',
        display: 'flex',
        gap: '8px',
        alignItems: 'center'
      }}>
        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#1f2937', flex: 1 }}>
          Gantt Chart
        </h3>
        
        {/* View Mode Buttons */}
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
      </div>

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
    </div>
  );
}

export default GanttPanel;
