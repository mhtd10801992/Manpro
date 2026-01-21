import React, { useState } from 'react';
import './DataPreviewPanel.css';

function DataPreviewPanel({ selectedSheetData, headers }) {
  const [collapsed, setCollapsed] = useState(false);
  const [rowsToShow, setRowsToShow] = useState(5);

  if (!selectedSheetData || selectedSheetData.length === 0) {
    return null;
  }

  const data = selectedSheetData.slice(0, rowsToShow);
  const totalRows = selectedSheetData.length;

  return (
    <div className="data-preview-panel">
      <div className="data-preview-header">
        <button
          className="collapse-btn"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          {collapsed ? '▶' : '▼'} 📋 Data Preview
        </button>
        <span className="data-stats">
          {headers?.length || 0} columns × {totalRows} rows
        </span>
      </div>

      {!collapsed && (
        <div className="data-preview-container">
          {/* Headers */}
          {headers && headers.length > 0 && (
            <div className="data-preview-info">
              <strong>Columns:</strong>
              <div className="headers-display">
                {headers.map((header, idx) => (
                  <span key={idx} className="header-tag">
                    {header}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Data Table */}
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  {headers && headers.map((header, idx) => (
                    <th key={idx}>{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row, rowIdx) => (
                  <tr key={rowIdx}>
                    {headers && headers.map((header, colIdx) => (
                      <td key={colIdx} title={String(row[header] || '')}>
                        {String(row[header] || '').substring(0, 50)}
                        {String(row[header] || '').length > 50 ? '...' : ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="data-preview-footer">
            <span className="row-count">
              Showing {Math.min(rowsToShow, totalRows)} of {totalRows} rows
            </span>
            <div className="preview-controls">
              {rowsToShow < totalRows && (
                <button
                  className="show-more-btn"
                  onClick={() => setRowsToShow(prev => Math.min(prev + 5, totalRows))}
                >
                  Show {Math.min(5, totalRows - rowsToShow)} more
                </button>
              )}
              {rowsToShow > 5 && (
                <button
                  className="show-less-btn"
                  onClick={() => setRowsToShow(5)}
                >
                  Show less
                </button>
              )}
            </div>
          </div>

          {/* Data Summary */}
          <div className="data-summary">
            <strong>Data Info:</strong> This data will be analyzed by the AI assistant. 
            You can ask questions about columns, trends, and generate charts.
          </div>
        </div>
      )}
    </div>
  );
}

export default DataPreviewPanel;
