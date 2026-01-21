import React, { useState, useEffect, useRef } from 'react';
import ChatPanel from './ChatPanel';
import DocumentUploadModal from './DocumentUploadModal';
import aiService from '../services/aiService';
import './AIAnalysisPage.css';

function AIAnalysisPage({ defects, projects, uploadedDocuments, onBack }) {
  const [chatCollapsed, setChatCollapsed] = useState(false);
  const [previewWidth, setPreviewWidth] = useState(40); // Percentage
  const [isDragging, setIsDragging] = useState(false);
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [localDefects, setLocalDefects] = useState(defects || []);
  const [localProjects, setLocalProjects] = useState(projects || []);
  const [currentDocumentName, setCurrentDocumentName] = useState('');
  const [documentRefreshTrigger, setDocumentRefreshTrigger] = useState(0);
  const containerRef = useRef(null);

  useEffect(() => {
    setLocalDefects(defects || []);
    setLocalProjects(projects || []);
  }, [defects, projects]);

  // Load saved width from localStorage
  useEffect(() => {
    const savedWidth = localStorage.getItem('ai-analysis-preview-width');
    if (savedWidth) {
      setPreviewWidth(parseInt(savedWidth));
    }
  }, []);

  // Handle mouse events for resizing
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isDragging || !containerRef.current) return;

      const container = containerRef.current;
      const containerRect = container.getBoundingClientRect();
      const newWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;
      
      // Constrain between 20% and 80%
      const constrainedWidth = Math.max(20, Math.min(80, newWidth));
      setPreviewWidth(constrainedWidth);
    };

    const handleMouseUp = () => {
      if (isDragging) {
        setIsDragging(false);
        // Save to localStorage
        localStorage.setItem('ai-analysis-preview-width', previewWidth.toString());
      }
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, previewWidth]);

  const handleDragStart = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDocumentSelect = (data, dataType, fileName) => {
    setCurrentDocumentName(fileName);
    
    if (dataType === 'defect') {
      setLocalDefects(data);
      setLocalProjects([]);
      // Set AI context for defects
      aiService.setDataContext(data, 'defects');
    } else if (dataType === 'project') {
      setLocalProjects(data);
      setLocalDefects([]);
      // Set AI context for projects
      aiService.setDataContext(data, 'projects');
    } else {
      // For 'other' type, treat as defects by default
      setLocalDefects(data);
      setLocalProjects([]);
      aiService.setDataContext(data, 'defects');
    }

    // Trigger ChatPanel to refresh its document list
    setDocumentRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="ai-analysis-page">
      {/* Header with back button */}
      <div className="ai-analysis-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            onClick={onBack}
            className="back-button"
            title="Back to Dashboard"
          >
            ◀ Back to Dashboard
          </button>
          <h1>🤖 AI Data Analyst</h1>
          {currentDocumentName && (
            <span className="current-document">
              📄 {currentDocumentName}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <p className="subtitle">Chat with AI to analyze your defect and project data</p>
          <button
            onClick={() => setShowDocumentModal(true)}
            className="document-button"
            title="Upload or select document"
          >
            📂 Documents
          </button>
        </div>
      </div>

      {/* Two-Column Layout with Resizable Divider */}
      <div 
        ref={containerRef}
        className="ai-analysis-container"
        style={{
          gridTemplateColumns: `${previewWidth}% 4px ${100 - previewWidth}%`
        }}
      >
        {/* Left Side: Document Preview */}
        <div className="document-preview-panel">
          <div className="preview-header">
            <h3>📄 Data Preview</h3>
          </div>
          
          <div className="preview-content">
            {localDefects && localDefects.length > 0 ? (
              <div>
                <div className="preview-section">
                  <h4>🔴 Defects ({localDefects.length})</h4>
                  <table className="preview-table">
                    <thead>
                      <tr>
                        {localDefects.length > 0 && Object.keys(localDefects[0]).slice(0, 5).map(key => (
                          <th key={key}>{key}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {localDefects.slice(0, 10).map((item, idx) => (
                        <tr key={idx}>
                          {Object.keys(item).slice(0, 5).map(key => (
                            <td key={key}>{String(item[key]).substring(0, 20)}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {localDefects.length > 10 && (
                    <p className="preview-footer">Showing 10 of {localDefects.length} records</p>
                  )}
                </div>
              </div>
            ) : localProjects && localProjects.length > 0 ? (
              <div>
                <div className="preview-section">
                  <h4>🔵 Projects ({localProjects.length})</h4>
                  <table className="preview-table">
                    <thead>
                      <tr>
                        {localProjects.length > 0 && Object.keys(localProjects[0]).slice(0, 5).map(key => (
                          <th key={key}>{key}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {localProjects.slice(0, 10).map((item, idx) => (
                        <tr key={idx}>
                          {Object.keys(item).slice(0, 5).map(key => (
                            <td key={key}>{String(item[key]).substring(0, 20)}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {localProjects.length > 10 && (
                    <p className="preview-footer">Showing 10 of {localProjects.length} records</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="preview-empty">
                <p>📁 No data loaded</p>
                <p style={{ fontSize: '12px', color: '#666' }}>Click "📂 Documents" to upload or select a file</p>
              </div>
            )}
          </div>
        </div>

        {/* Resizable Divider */}
        <div 
          className={`resize-divider ${isDragging ? 'dragging' : ''}`}
          onMouseDown={handleDragStart}
          title="Drag to resize panels"
        >
          <div className="resize-handle"></div>
        </div>

        {/* Right Side: Chat Panel */}
        <div className="chat-panel-wrapper">
          <ChatPanel
            defects={localDefects}
            projects={localProjects}
            uploadedDocuments={uploadedDocuments}
            collapsed={chatCollapsed}
            setCollapsed={setChatCollapsed}
            documentRefreshTrigger={documentRefreshTrigger}
          />
        </div>
      </div>

      {/* Document Upload/Select Modal */}
      <DocumentUploadModal
        isOpen={showDocumentModal}
        onClose={() => setShowDocumentModal(false)}
        onDocumentSelect={handleDocumentSelect}
      />
    </div>
  );
}

export default AIAnalysisPage;
