import React, { useEffect, useRef, useState } from 'react';
import Gantt from 'frappe-gantt';
import 'frappe-gantt/dist/frappe-gantt.css';
import ganttService from '../services/ganttService';

function GanttPanel({ projects, collapsed, setCollapsed }) {
  const ganttRef = useRef(null);
  const ganttInstanceRef = useRef(null);
  const [height, setHeight] = useState(380);
  const [viewMode, setViewMode] = useState('Day');
  const isDragging = useRef(false);
  const panelRef = useRef(null);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isDragging.current) return;
      
      const newHeight = e.clientY - 75; // 75 = top offset (50px nav + 15px padding + 10px margin)
      
      if (newHeight >= 120 && newHeight <= 600) {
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

  useEffect(() => {
    if (collapsed || !projects.length || !ganttRef.current) {
      return;
    }

    let tasks = ganttService.prepareGanttTasks(projects);
    
    // Ensure minimum 10 rows for better visibility
    const today = new Date().toISOString().slice(0, 10);
    const minRows = 10;
    while (tasks.length < minRows) {
      tasks.push({
        id: `placeholder-${tasks.length + 1}`,
        name: '',
        start: today,
        end: today,
        progress: 0,
        custom_class: 'placeholder-task'
      });
    }

    try {
      // Clear previous instance
      if (ganttInstanceRef.current) {
        ganttRef.current.innerHTML = '';
      }

      ganttInstanceRef.current = new Gantt(ganttRef.current, tasks, {
        view_mode: viewMode,
        date_format: 'YYYY-MM-DD',
        bar_height: 28,
        bar_corner_radius: 3,
        padding: 18,
        custom_popup_html: function(task) {
          const isSubTask = task.custom_class === 'sub-task';
          return `
            <div class="gantt-popup">
              <div style="font-weight: 600; color: ${isSubTask ? '#10b981' : '#3b82f6'}">${task.name}</div>
              <div style="font-size: 12px; margin-top: 4px;">${task.start} → ${task.end}</div>
              <div style="font-size: 12px; margin-top: 2px;">Progress: ${task.progress}%</div>
            </div>
          `;
        },
        on_click: (task) => console.log('Task clicked:', task),
        on_date_change: (task, start, end) => console.log('Date changed:', task, start, end)
      });

      // Apply custom classes to bars after rendering
      setTimeout(() => {
        tasks.forEach((task) => {
          if (task.custom_class) {
            const barElement = ganttRef.current?.querySelector(`[data-id="${task.id}"]`);
            if (barElement) {
              barElement.classList.add(task.custom_class);
            }
          }
        });
      }, 100);
    } catch (err) {
      console.error('Gantt render error:', err);
      if (ganttRef.current) {
        ganttRef.current.textContent = 'Failed to render Gantt: ' + err.message;
      }
    }
  }, [projects, collapsed, viewMode]);

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    if (ganttInstanceRef.current && ganttInstanceRef.current.change_view_mode) {
      ganttInstanceRef.current.change_view_mode(mode);
    }
  };

  const downloadGanttChart = async () => {
    try {
      const { default: html2canvas } = await import('html2canvas');
      const ganttElement = ganttRef.current;
      
      if (!ganttElement) {
        alert('Gantt chart not found');
        return;
      }

      // Capture the gantt chart as an image
      const canvas = await html2canvas(ganttElement, {
        backgroundColor: '#0f172a',
        scale: 2,
        allowTaint: true,
        useCORS: true
      });

      // Create download link
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `gantt-chart-${new Date().toISOString().split('T')[0]}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      console.log('Gantt chart downloaded successfully');
    } catch (error) {
      console.error('Failed to download Gantt chart:', error);
      alert('Failed to download Gantt chart. Make sure html2canvas is installed.');
    }
  };

  return (
    <div ref={panelRef} id="ganttPanel" className={collapsed ? 'collapsed' : ''} style={{ height: collapsed ? '36px' : `${height}px` }}>
      <div className="panel-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
        <h3>Gantt Chart</h3>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {!collapsed && (
            <>
              <select
                value={viewMode}
                onChange={(e) => handleViewModeChange(e.target.value)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid #374151',
                  background: '#020617',
                  color: '#e5e7eb',
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                <option value="Day">Daily View</option>
                <option value="Week">Weekly View</option>
                <option value="Month">Monthly View</option>
                <option value="Year">Yearly View</option>
              </select>
              <button
                onClick={downloadGanttChart}
                title="Download Gantt chart as image"
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: '1px solid #374151',
                  background: '#1e40af',
                  color: '#e5e7eb',
                  fontSize: '13px',
                  cursor: 'pointer',
                  fontWeight: 500,
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.background = '#1e3a8a'}
                onMouseLeave={(e) => e.target.style.background = '#1e40af'}
              >
                📥 Download
              </button>
            </>
          )}
          <button
            id="showGanttBtn"
            className="secondary"
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? 'Show Gantt' : 'Hide Gantt'}
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          <div ref={ganttRef} id="ganttWrapper" className="gantt-container">
            {!projects.length && 'No project data to build Gantt.'}
          </div>
          <div className="gantt-handle" onMouseDown={handleMouseDown} />
        </>
      )}
    </div>
  );
}

export default GanttPanel;
