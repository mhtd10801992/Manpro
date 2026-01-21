import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import documentService from '../services/documentService';
import firebaseStorageService from '../services/firebaseStorageService';
import './DocumentUploadModal.css';

function DocumentUploadModal({ isOpen, onClose, onDocumentSelect }) {
  const [activeTab, setActiveTab] = useState('upload');
  const [uploading, setUploading] = useState(false);
  const [dbDocuments, setDbDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');

  // Load database documents when modal opens
  useEffect(() => {
    if (isOpen && activeTab === 'database') {
      loadDocuments();
    }
  }, [isOpen, activeTab]);

  const loadDocuments = async () => {
    setLoadingDocs(true);
    try {
      const documents = await documentService.getUserDocuments();
      setDbDocuments(documents);
    } catch (error) {
      console.error('Error loading documents:', error);
    } finally {
      setLoadingDocs(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const fileExtension = file.name.split('.').pop().toLowerCase();
      let parsedData = [];
      let fileType = 'other';

      if (fileExtension === 'xlsx' || fileExtension === 'xls') {
        const data = await file.arrayBuffer();
        const workbook = XLSX.read(data, { type: 'buffer' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        parsedData = XLSX.utils.sheet_to_json(worksheet);
        
        // Determine file type based on columns
        if (parsedData.length > 0) {
          const columns = Object.keys(parsedData[0]).map(col => col.toLowerCase());
          if (columns.includes('severity') || columns.includes('priority') || columns.includes('status')) {
            fileType = 'defect';
          } else if (columns.includes('project') || columns.includes('task') || columns.includes('progress')) {
            fileType = 'project';
          }
        }
      } else if (fileExtension === 'csv') {
        const text = await file.text();
        const lines = text.split('\n');
        const headers = lines[0].split(',').map(h => h.trim());
        
        parsedData = lines.slice(1)
          .filter(line => line.trim())
          .map(line => {
            const values = line.split(',');
            const obj = {};
            headers.forEach((header, index) => {
              obj[header] = values[index]?.trim() || '';
            });
            return obj;
          });

        // Determine file type for CSV
        if (parsedData.length > 0) {
          const columns = Object.keys(parsedData[0]).map(col => col.toLowerCase());
          if (columns.includes('severity') || columns.includes('priority') || columns.includes('status')) {
            fileType = 'defect';
          } else if (columns.includes('project') || columns.includes('task') || columns.includes('progress')) {
            fileType = 'project';
          }
        }
      }

      // Save to Firebase Storage
      let firebasePath = null;
      let downloadURL = null;
      try {
        const uploadResult = await firebaseStorageService.uploadDocument(
          file,
          fileType,
          'default-user'
        );
        firebasePath = uploadResult.firebasePath;
        downloadURL = uploadResult.downloadURL;
        console.log('Document uploaded to Firebase:', firebasePath);
      } catch (storageError) {
        console.error('Error uploading to Firebase Storage:', storageError);
        // Continue with database-only save if storage fails
      }

      // Save document reference to Firestore
      await documentService.saveDocumentReference({
        name: file.name,
        type: fileExtension,
        fileType: fileType,
        uploadedAt: new Date().toISOString(),
        isExcel: ['xlsx', 'xls'].includes(fileExtension),
        userId: 'default-user',
        firebasePath: firebasePath,
        downloadURL: downloadURL,
        size: file.size,
        sizeKB: (file.size / 1024).toFixed(2)
      });

      // Call the callback with the parsed data
      onDocumentSelect(parsedData, fileType, file.name);
      onClose();

    } catch (error) {
      console.error('Error processing file:', error);
      alert('Error processing file. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleDocumentSelect = async (document) => {
    try {
      let parsedData = [];
      let fileType = document.fileType || 'other';

      // If we have a download URL, retrieve the file from Firebase
      if (document.downloadURL) {
        try {
          const response = await fetch(document.downloadURL);
          const blob = await response.blob();
          const file = new File([blob], document.name);

          // Parse the file based on type
          if (document.isExcel) {
            const data = await file.arrayBuffer();
            const workbook = XLSX.read(data, { type: 'buffer' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            parsedData = XLSX.utils.sheet_to_json(worksheet);
          } else if (document.type === 'csv') {
            const text = await file.text();
            const lines = text.split('\n');
            const headers = lines[0].split(',').map(h => h.trim());
            
            parsedData = lines.slice(1)
              .filter(line => line.trim())
              .map(line => {
                const values = line.split(',');
                const obj = {};
                headers.forEach((header, index) => {
                  obj[header] = values[index]?.trim() || '';
                });
                return obj;
              });
          }

          console.log(`Retrieved and parsed ${document.name}: ${parsedData.length} rows`);

          // Call the callback with the retrieved data
          if (parsedData.length > 0) {
            onDocumentSelect(parsedData, fileType, document.name);
            onClose();
          } else {
            alert('Could not parse document data. File may be empty or corrupted.');
          }
        } catch (fetchError) {
          console.error('Error retrieving document from storage:', fetchError);
          alert('Could not retrieve document from storage. Please try again.');
        }
      } else {
        alert(`Document "${document.name}" has no associated file. Please re-upload it.`);
      }
    } catch (error) {
      console.error('Error selecting document:', error);
      alert('Error selecting document. Please try again.');
    }
  };

  const filteredDocuments = dbDocuments.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === 'all' || doc.fileType === filterType;
    return matchesSearch && matchesFilter;
  });

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>📂 Document Manager</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>

        <div className="modal-tabs">
          <button 
            className={`tab-button ${activeTab === 'upload' ? 'active' : ''}`}
            onClick={() => setActiveTab('upload')}
          >
            📤 Upload Document
          </button>
          <button 
            className={`tab-button ${activeTab === 'database' ? 'active' : ''}`}
            onClick={() => setActiveTab('database')}
          >
            💾 Select from Database
          </button>
        </div>

        <div className="modal-body">
          {activeTab === 'upload' ? (
            <div className="upload-section">
              <div className="upload-area">
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="file-input"
                  id="file-upload"
                />
                <label htmlFor="file-upload" className="file-upload-label">
                  {uploading ? (
                    <div>
                      <div className="spinner"></div>
                      <p>Processing file...</p>
                    </div>
                  ) : (
                    <div>
                      <div className="upload-icon">📁</div>
                      <p>Click to upload Excel or CSV file</p>
                      <small>Supported: .xlsx, .xls, .csv</small>
                    </div>
                  )}
                </label>
              </div>
            </div>
          ) : (
            <div className="database-section">
              <div className="search-filters">
                <input
                  type="text"
                  placeholder="Search documents..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
                <select 
                  value={filterType} 
                  onChange={(e) => setFilterType(e.target.value)}
                  className="filter-select"
                >
                  <option value="all">All Types</option>
                  <option value="defect">Defects</option>
                  <option value="project">Projects</option>
                  <option value="other">Other</option>
                </select>
                <button onClick={loadDocuments} className="refresh-button" disabled={loadingDocs}>
                  {loadingDocs ? '⏳' : '🔄'} Refresh
                </button>
              </div>

              <div className="documents-list">
                {loadingDocs ? (
                  <div className="loading-state">
                    <div className="spinner"></div>
                    <p>Loading documents...</p>
                  </div>
                ) : filteredDocuments.length > 0 ? (
                  <div className="documents-grid">
                    {filteredDocuments.map((doc) => (
                      <div key={doc.id} className="document-card">
                        <div className="document-info">
                          <div className="document-name">{doc.name}</div>
                          <div className="document-meta">
                            <span className={`type-badge ${doc.fileType}`}>
                              {doc.fileType === 'defect' ? '🔴' : doc.fileType === 'project' ? '🔵' : '🟣'} 
                              {doc.fileType}
                            </span>
                            <span className="upload-date">
                              {new Date(doc.uploadedAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <button 
                          className="select-button"
                          onClick={() => handleDocumentSelect(doc)}
                        >
                          Select
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <p>📭 No documents found</p>
                    <small>Try adjusting your search or filter criteria</small>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DocumentUploadModal;