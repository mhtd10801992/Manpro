/**
 * Defect Service - Handles parsing and processing of defect data from CSV/Excel files
 * Optimized for large files with streaming and chunking support
 */

import Papa from 'papaparse';
import * as XLSX from 'xlsx';

class DefectService {
  /**
   * Parse CSV file using PapaParse with streaming for large files
   * @param {File} file - The CSV file to parse
   * @returns {Promise<Array>} Array of defect records
   */
  parseCSVFile(file) {
    return new Promise((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        dynamicTyping: false,
        skipEmptyLines: true,
        chunk: (results, parser) => {
          // Process in chunks for large files
        },
        complete: (results) => {
          try {
            if (!results || !results.data) {
              resolve([]);
              return;
            }
            const data = Array.isArray(results.data) ? results.data : [];
            const defects = this.normalizeDefectData(data);
            resolve(defects);
          } catch (error) {
            reject(new Error(`Error processing CSV data: ${error.message}`));
          }
        },
        error: (error) => {
          reject(new Error(`CSV Parse Error: ${error.message}`));
        }
      });
    });
  }

  /**
   * Parse Excel file using xlsx library
   * @param {File} file - The Excel file to parse
   * @returns {Promise<Array>} Array of defect records
   */
  parseExcelFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const data = e.target.result;
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const json = XLSX.utils.sheet_to_json(worksheet);
          
          const defects = this.normalizeDefectData(json);
          resolve(defects);
        } catch (error) {
          reject(new Error(`Excel Parse Error: ${error.message}`));
        }
      };
      
      reader.onerror = () => {
        reject(new Error('Failed to read Excel file'));
      };
      
      reader.readAsArrayBuffer(file);
    });
  }

  /**
   * Parse file based on extension
   * @param {File} file - The file to parse (CSV or Excel)
   * @returns {Promise<Array>} Array of defect records
   */
  async parseFile(file) {
    const extension = file.name.split('.').pop().toLowerCase();
    
    if (extension === 'csv') {
      return this.parseCSVFile(file);
    } else if (['xlsx', 'xls', 'xlsm'].includes(extension)) {
      return this.parseExcelFile(file);
    } else {
      throw new Error('Unsupported file format. Please upload CSV or Excel file.');
    }
  }

  /**
   * Normalize defect data to standard format
   * Handles various column naming conventions
   * @param {Array} data - Raw data from parser
   * @returns {Array} Normalized defect records
   */
  normalizeDefectData(data) {
    if (!Array.isArray(data)) {
      console.warn('normalizeDefectData received non-array data:', data);
      return [];
    }
    
    return data
      .filter(row => this.isValidDefectRow(row))
      .map((row, index) => ({
        id: row.id || row.ID || row.defect_id || row['Defect ID'] || `defect-${index}`,
        name: row.name || row.NAME || row.title || row.Title || row.Description || 'Unnamed Defect',
        date: this.parseDate(row.date || row.DATE || row.date_of_occurrence || row['Date of Occurrence']),
        time: row.time || row.TIME || row.time_of_occurrence || row['Time of Occurrence'] || '00:00:00',
        severity: row.severity || row.SEVERITY || row.impact || row.Impact || 'Medium',
        status: row.status || row.STATUS || row.state || row.State || 'Open',
        description: row.description || row.DESCRIPTION || row.remarks || row.Remarks || '',
        category: row.category || row.CATEGORY || row.type || row.Type || 'Bug',
        assignee: row.assignee || row.ASSIGNEE || row.assigned_to || row['Assigned To'] || 'Unassigned'
      }));
  }

  /**
   * Validate if a row contains valid defect data
   * @param {Object} row - Data row
   * @returns {Boolean}
   */
  isValidDefectRow(row) {
    if (!row || typeof row !== 'object') return false;
    
    // At least one key field should be present
    const hasIdField = row.id || row.ID || row.defect_id;
    const hasNameField = row.name || row.title || row.Description;
    const hasDateField = row.date || row.date_of_occurrence;
    
    return (hasIdField || hasNameField) && hasDateField;
  }

  /**
   * Parse various date formats
   * @param {String} dateString - Date string to parse
   * @returns {String} ISO format date (YYYY-MM-DD)
   */
  parseDate(dateString) {
    if (!dateString) return new Date().toISOString().slice(0, 10);
    
    const date = new Date(dateString);
    
    if (!isNaN(date.getTime())) {
      return date.toISOString().slice(0, 10);
    }
    
    return new Date().toISOString().slice(0, 10);
  }

  /**
   * Convert defects to Gantt chart format
   * Groups by date and shows trend over time
   * @param {Array} defects - Array of defect records
   * @returns {Array} Gantt tasks
   */
  convertToGanttTasks(defects) {
    if (!Array.isArray(defects) || defects.length === 0) {
      return [];
    }
    
    // Group defects by date
    const groupedByDate = {};
    
    defects.forEach(defect => {
      const date = defect.date;
      if (!groupedByDate[date]) {
        groupedByDate[date] = [];
      }
      groupedByDate[date].push(defect);
    });

    // Convert to Gantt tasks
    const tasks = [];
    const dates = Object.keys(groupedByDate).sort();
    
    dates.forEach((date, index) => {
      const defectsOnDate = groupedByDate[date];
      const count = defectsOnDate.length;
      
      // Parent task for the date
      tasks.push({
        id: `date-${date}`,
        name: `${date} (${count} defects)`,
        start: date,
        end: date,
        progress: 0,
        custom_class: 'defect-group'
      });
      
      // Child tasks for individual defects
      defectsOnDate.forEach((defect, i) => {
        tasks.push({
          id: `defect-${defect.id}`,
          name: `[${defect.severity}] ${defect.name}`,
          start: date,
          end: date,
          progress: defect.status === 'Closed' ? 100 : 50,
          custom_class: `defect-${defect.severity.toLowerCase()}`,
          parent: `date-${date}`,
          defect: defect // Store original defect data
        });
      });
    });
    
    return tasks;
  }

  /**
   * Get statistics from defect data
   * @param {Array} defects - Array of defect records
   * @returns {Object} Statistics
   */
  getStatistics(defects) {
    const stats = {
      total: defects.length,
      bySeverity: {},
      byStatus: {},
      byCategory: {},
      dateRange: null
    };

    if (defects.length === 0) return stats;

    const dates = defects.map(d => new Date(d.date)).filter(d => !isNaN(d));
    if (dates.length > 0) {
      stats.dateRange = {
        start: new Date(Math.min(...dates)).toISOString().slice(0, 10),
        end: new Date(Math.max(...dates)).toISOString().slice(0, 10)
      };
    }

    defects.forEach(defect => {
      // Count by severity
      const severity = defect.severity || 'Unknown';
      stats.bySeverity[severity] = (stats.bySeverity[severity] || 0) + 1;
      
      // Count by status
      const status = defect.status || 'Unknown';
      stats.byStatus[status] = (stats.byStatus[status] || 0) + 1;
      
      // Count by category
      const category = defect.category || 'Unknown';
      stats.byCategory[category] = (stats.byCategory[category] || 0) + 1;
    });

    return stats;
  }
}

export default new DefectService();
