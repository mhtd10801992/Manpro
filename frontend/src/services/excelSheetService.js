/**
 * Excel Sheet Service - Handles extraction of sheets and headers from Excel files
 */

import * as XLSX from 'xlsx';

class ExcelSheetService {
  /**
   * Extract sheet names from an Excel file
   * @param {File} file - The Excel file
   * @returns {Promise<Array>} Array of sheet names
   */
  async getSheetNames(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const data = e.target.result;
          const workbook = XLSX.read(data, { type: 'array' });
          resolve(workbook.SheetNames);
        } catch (error) {
          reject(new Error(`Failed to read Excel file: ${error.message}`));
        }
      };
      
      reader.onerror = () => {
        reject(new Error('Failed to read file'));
      };
      
      reader.readAsArrayBuffer(file);
    });
  }

  /**
   * Extract headers from a specific sheet
   * @param {File} file - The Excel file
   * @param {string} sheetName - The sheet name to extract headers from
   * @returns {Promise<Array>} Array of column headers
   */
  async getSheetHeaders(file, sheetName) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const data = e.target.result;
          const workbook = XLSX.read(data, { type: 'array' });
          const worksheet = workbook.Sheets[sheetName];
          
          if (!worksheet) {
            reject(new Error(`Sheet "${sheetName}" not found`));
            return;
          }
          
          // Get the first row as headers
          const firstRow = XLSX.utils.sheet_to_json(worksheet, { header: 1 })[0];
          
          if (!firstRow || !Array.isArray(firstRow)) {
            resolve([]);
            return;
          }
          
          resolve(firstRow.filter(h => h !== null && h !== undefined));
        } catch (error) {
          reject(new Error(`Failed to extract headers: ${error.message}`));
        }
      };
      
      reader.onerror = () => {
        reject(new Error('Failed to read file'));
      };
      
      reader.readAsArrayBuffer(file);
    });
  }

  /**
   * Extract all data from a specific sheet
   * @param {File} file - The Excel file
   * @param {string} sheetName - The sheet name
   * @returns {Promise<Array>} Array of objects representing rows
   */
  async getSheetData(file, sheetName) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const data = e.target.result;
          const workbook = XLSX.read(data, { type: 'array' });
          const worksheet = workbook.Sheets[sheetName];
          
          if (!worksheet) {
            reject(new Error(`Sheet "${sheetName}" not found`));
            return;
          }
          
          const jsonData = XLSX.utils.sheet_to_json(worksheet);
          resolve(jsonData);
        } catch (error) {
          reject(new Error(`Failed to extract data: ${error.message}`));
        }
      };
      
      reader.onerror = () => {
        reject(new Error('Failed to read file'));
      };
      
      reader.readAsArrayBuffer(file);
    });
  }
}

export default new ExcelSheetService();
