import React, { useState, useRef } from 'react';
import defectService from '../services/defectService';
import firebaseStorageService from '../services/firebaseStorageService';

function SessionPanel({ sessions, onSave, onLoad, currentSession, onImportWorkflow, onImportDefects, uploadedDocuments, setUploadedDocuments }) {
  const [sessionName, setSessionName] = useState('');
  const [uploadProgress, setUploadProgress] = useState({}); // Track upload progress per file
  const fileInputRef = useRef(null);

  const handleSave = () => {
    if (!sessionName.trim()) return;
    onSave(sessionName.trim());
  };

  const handleLoad = () => {
    const selectedSession = document.getElementById('sessionList').value;
    if (selectedSession) {
      onLoad(selectedSession);
    }
  };

  const handleImportFile = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const docId = `doc-${Date.now()}`;
    
    try {
      const extension = file.name.split('.').pop().toLowerCase();
      
      // Determine file type
      const isDefectFile = file.name.toLowerCase().includes('defect');
      const fileType = isDefectFile ? 'defect' : 'project';
      
      // Show uploading state
      setUploadProgress(prev => ({ ...prev, [docId]: 0 }));
      
      // Upload to Firebase Storage
      console.log(`Uploading ${file.name} to Firebase...`);
      const firebaseDoc = await firebaseStorageService.uploadDocument(file, fileType, 'default-user');
      
      // Create document object with Firebase reference
      const newDoc = {
        id: docId,
        name: file.name,
        size: firebaseDoc.sizeKB,
        type: extension,
        uploadedAt: firebaseDoc.uploadedAt,
        fileObject: file, // Keep local file reference for parsing
        firebasePath: firebaseDoc.firebasePath, // Firebase storage path
        downloadURL: firebaseDoc.downloadURL, // Firebase download URL
        fileType: fileType,
        isCloudStored: true
      };
      
      if (setUploadedDocuments) {
        setUploadedDocuments(prev => [newDoc, ...prev]);
      }
      
      setUploadProgress(prev => ({ ...prev, [docId]: 100 }));
      console.log(`File uploaded to Firebase: ${firebaseDoc.firebasePath}`);
      
      // Try to detect if it's a defect file and process it
      if (isDefectFile && ['csv', 'xlsx', 'xls', 'xlsm'].includes(extension)) {
        // Handle as defect file
        try {
          console.log('Parsing defect file:', file.name);
          const defects = await defectService.parseFile(file);
          console.log('Parsed defects:', defects);
          if (onImportDefects) {
            console.log('Calling onImportDefects with', defects.length, 'defects');
            onImportDefects(defects);
          } else {
            console.warn('onImportDefects callback not provided');
          }
          alert(`✅ Successfully imported ${defects.length} defects!`);
        } catch (error) {
          console.error('Error parsing defects:', error);
          alert(`Error importing defects: ${error.message}`);
        }
      } else if (extension === 'csv') {
        // Handle CSV file as projects
        const text = await file.text();
        const lines = text.split('\n');
        const headers = lines[0].split(',').map(h => h.trim());
        
        const projects = lines.slice(1)
          .filter(line => line.trim())
          .map((line, idx) => {
            const values = line.split(',').map(v => v.trim());
            return {
              id: `imported-${Date.now()}-${idx}`,
              name: values[headers.indexOf('Name') || 0] || `Project ${idx + 1}`,
              assigned: values[headers.indexOf('Assigned') || 1] || '',
              start: values[headers.indexOf('Start') || 2] || '',
              end: values[headers.indexOf('End') || 3] || '',
              status: values[headers.indexOf('Status') || 4] || 'Active',
              percent: parseInt(values[headers.indexOf('Percent') || 5]) || 0,
              subActivities: []
            };
          });

        // Save as new session
        const sessionName = file.name.replace(/\.[^/.]+$/, '');
        if (onImportWorkflow) {
          onImportWorkflow(projects, sessionName);
        }
      } else if (['xlsx', 'xls'].includes(extension)) {
        // Handle Excel file as projects
        const XLSX = require('xlsx');
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer);
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(worksheet);
        
        const projects = data.map((row, idx) => ({
          id: `imported-${Date.now()}-${idx}`,
          name: row.Name || row.name || `Project ${idx + 1}`,
          assigned: row.Assigned || row.assigned || '',
          start: row.Start || row.start || '',
          end: row.End || row.end || '',
          status: row.Status || row.status || 'Active',
          percent: parseInt(row.Percent || row.percent) || 0,
          subActivities: []
        }));

        const sessionName = file.name.replace(/\.[^/.]+$/, '');
        if (onImportWorkflow) {
          onImportWorkflow(projects, sessionName);
        }
      } else {
        alert('Please upload a CSV or Excel file');
        // Remove from list if not supported
        if (setUploadedDocuments) {
          setUploadedDocuments(prev => prev.filter(doc => doc.id !== newDoc.id));
        }
      }
    } catch (error) {
      console.error('Error importing file:', error);
      alert(`Error importing file: ${error.message}`);
      // Remove failed document
      if (setUploadedDocuments) {
        setUploadedDocuments(prev => prev.slice(1));
      }    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="section">
      <label htmlFor="sessionName">Project Sessions</label>
      <div className="row">
        <input
          id="sessionName"
          type="text"
          placeholder="Session name"
          value={sessionName}
          onChange={(e) => setSessionName(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSave()}
        />
        <button onClick={handleSave}>Save</button>
      </div>

      <label htmlFor="sessionList">
        Saved Sessions
        {currentSession && (
          <span style={{ fontSize: '11px', color: '#10b981', marginLeft: '8px' }}>
            (Active: {currentSession})
          </span>
        )}
      </label>
      <select id="sessionList" aria-label="Saved sessions" defaultValue={currentSession || ''}>
        {sessions.map((name) => (
          <option key={name} value={name}>
            {name} {name === currentSession ? '● ' : ''}
          </option>
        ))}
      </select>

      <button className="secondary" onClick={handleLoad}>
        Load Session
      </button>

      {uploadedDocuments && uploadedDocuments.length > 0 && (
        <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #e5e7eb' }}>
          <label>📄 Uploaded Documents ({uploadedDocuments.length})</label>
          <div style={{ marginTop: '8px' }}>
            {uploadedDocuments.map((doc) => (
              <div 
                key={doc.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 12px',
                  backgroundColor: '#f9fafb',
                  border: '1px solid #e5e7eb',
                  borderRadius: '4px',
                  marginBottom: '6px',
                  fontSize: '13px'
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: '500', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {doc.name}
                  </div>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>
                    {(doc.size / 1024).toFixed(1)} KB • {doc.type} • {new Date(doc.uploadedAt).toLocaleDateString()}
                  </div>
                </div>
                <button
                  onClick={async () => {
                    try {
                      // Delete from Firebase if it exists there
                      if (doc.firebasePath) {
                        console.log(`Deleting from Firebase: ${doc.firebasePath}`);
                        await firebaseStorageService.deleteDocument(doc.firebasePath);
                      }
                      
                      // Remove from local list
                      if (setUploadedDocuments) {
                        setUploadedDocuments(prev => prev.filter(d => d.id !== doc.id));
                      }
                    } catch (error) {
                      console.error('Error deleting document:', error);
                      alert(`Failed to delete file: ${error.message}`);
                    }
                  }}
                  style={{
                    marginLeft: '8px',
                    padding: '4px 8px',
                    backgroundColor: '#fee2e2',
                    color: '#dc2626',
                    border: '1px solid #fecaca',
                    borderRadius: '3px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: '500',
                    whiteSpace: 'nowrap'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.backgroundColor = '#fecaca';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.backgroundColor = '#fee2e2';
                  }}
                  title="Delete document"
                >
                  🗑️ Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default SessionPanel;
