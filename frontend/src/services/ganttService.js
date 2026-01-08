// Gantt utilities
export const ganttService = {
  parseDate(dateStr) {
    if (!dateStr) return null;
    const s = String(dateStr).trim();
    if (!s) return null;

    // Already ISO format
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

    // Handle slashes, dots, or dashes like 1/2/1992 or 01.02.1992
    const parts = s.split(/[\/\.\-]/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 3) return null;

    let a = parseInt(parts[0], 10);
    let b = parseInt(parts[1], 10);
    let c = parseInt(parts[2], 10);
    
    if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(c)) return null;

    // Normalize year
    if (c < 100) c = (c < 50) ? 2000 + c : 1900 + c;

    let year = c, month = null, day = null;
    
    if (a > 31 || b > 31) return null;
    if (a > 12) {
      day = a;
      month = b;
    } else if (b > 12) {
      day = b;
      month = a;
    } else {
      // Assume MM/DD/YYYY (US format)
      month = a;
      day = b;
    }

    if (month < 1 || month > 12 || day < 1 || day > 31) return null;

    return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  },

  prepareGanttTasks(projects) {
    const today = new Date().toISOString().slice(0, 10);
    const tasks = [];
    
    projects.forEach((p, idx) => {
      const startIso = this.parseDate(p.start);
      const endIso = this.parseDate(p.end);
      
      // Ensure valid dates, default to today
      let start = startIso || today;
      let end = endIso || today;
      
      // Ensure end is not before start
      if (start && end && end < start) {
        end = start;
      }

      // Add main project task
      const mainTaskId = 'T' + (idx + 1);
      tasks.push({
        id: mainTaskId,
        name: p.name || `Task ${idx + 1}`,
        start,
        end,
        progress: Math.min(100, Math.max(0, Math.round(p.percent) || 0)),
        custom_class: 'main-task'
      });

      // Add sub-activities if they exist
      if (p.subActivities && p.subActivities.length > 0) {
        p.subActivities.forEach((sub, subIdx) => {
          const subStartIso = this.parseDate(sub.start);
          const subEndIso = this.parseDate(sub.end);
          
          // Ensure valid dates for sub-activities
          let subStart = subStartIso || start;
          let subEnd = subEndIso || subStart;
          
          // Ensure end is not before start
          if (subStart && subEnd && subEnd < subStart) {
            subEnd = subStart;
          }

          tasks.push({
            id: `${mainTaskId}_${subIdx + 1}`,
            name: `  └─ ${sub.name}`,
            start: subStart,
            end: subEnd,
            progress: Math.min(100, Math.max(0, Math.round(sub.percent) || 0)),
            custom_class: 'sub-task',
            dependencies: mainTaskId
          });
        });
      }
    });
    
    return tasks;
  }
};

export default ganttService;
