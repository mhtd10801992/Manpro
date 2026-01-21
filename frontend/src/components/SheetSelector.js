import React, { useState } from 'react';
import excelSheetService from '../services/excelSheetService';
import firebaseStorageService from '../services/firebaseStorageService';
import './SheetSelector.css';

function SheetSelector({ uploadedDocuments, onSheetSelect }) {
  const [sheets, setSheets] = useState({}); // { docId: [sheetNames] }
  const [selectedSheet, setSelectedSheet] = useState({}); // { docId: sheetName }
  const [headers, setHeaders] = useState({}); // { docId: [headers] }
  const [sheetData, setSheetData] = useState({}); // { docId: [data rows] }
  const [loading, setLoading] = useState({}); // { docId: boolean }
  const [error, setError] = useState({}); // { docId: errorString }
  const [expandedDoc, setExpandedDoc] = useState(null); // Which document is expanded

  // Get Excel files from uploaded documents
  const excelFiles = uploadedDocuments?.filter(doc => 
    ['xlsx', 'xls', 'xlsm'].includes(doc.type?.toLowerCase())
  ) || [];

  const handleDocumentClick = async (doc) => {
    const isExpanding = expandedDoc !== doc.id;
    setExpandedDoc(isExpanding ? doc.id : null);

    // Load sheet names when document is expanded
    if (isExpanding && !sheets[doc.id]) {
      setLoading(prev => ({ ...prev, [doc.id]: true }));
      setError(prev => ({ ...prev, [doc.id]: null }));

      try {
        let fileObject = doc.fileObject;
        
        // If file is cloud-stored, download from Firebase
        if (doc.isCloudStored && doc.firebasePath && !fileObject) {
          console.log(`Downloading file from Firebase: ${doc.firebasePath}`);
          const fileBytes = await firebaseStorageService.downloadDocument(doc.firebasePath);
          fileObject = firebaseStorageService.bytesToFile(fileBytes, doc.name, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        }
        
        if (!fileObject) {
          throw new Error('File data not available. Please re-upload the file.');
        }

        const sheetNames = await excelSheetService.getSheetNames(fileObject);
        setSheets(prev => ({
          ...prev,
          [doc.id]: sheetNames
        }));
      } catch (err) {
        console.error('Error loading sheets:', err);
        setError(prev => ({
          ...prev,
          [doc.id]: err.message
        }));
      } finally {
        setLoading(prev => ({ ...prev, [doc.id]: false }));
      }
    }
  };

  const handleSheetSelect = async (docId, sheetName, file, doc) => {
    setSelectedSheet(prev => ({
      ...prev,
      [docId]: sheetName
    }));

    setLoading(prev => ({ ...prev, [docId]: true }));

    try {
      let fileObject = file;
      
      // If file is cloud-stored, download from Firebase
      if (doc?.isCloudStored && doc?.firebasePath && !fileObject) {
        console.log(`Downloading file from Firebase for header extraction: ${doc.firebasePath}`);
        const fileBytes = await firebaseStorageService.downloadDocument(doc.firebasePath);
        fileObject = firebaseStorageService.bytesToFile(fileBytes, doc.name, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      }
      
      if (!fileObject) {
        throw new Error('File not available for header extraction');
      }
      
      const sheetHeaders = await excelSheetService.getSheetHeaders(fileObject, sheetName);
      setHeaders(prev => ({
        ...prev,
        [docId]: sheetHeaders
      }));

      // Load actual data from the sheet
      console.log(`Loading data from sheet: ${sheetName}`);
      const sheetDataArray = await excelSheetService.getSheetData(fileObject, sheetName);
      setSheetData(prev => ({
        ...prev,
        [docId]: sheetDataArray
      }));

      console.log(`Loaded ${sheetDataArray.length} rows from ${sheetName}`);

      // Notify parent component with complete data
      if (onSheetSelect) {
        onSheetSelect({ 
          docId, 
          sheetName, 
          headers: sheetHeaders,
          data: sheetDataArray,
          file: fileObject,
          firebasePath: doc?.firebasePath
        });
      }
    } catch (err) {
      console.error('Error selecting sheet:', err);
      setError(prev => ({
        ...prev,
        [docId]: err.message
      }));
    } finally {
      setLoading(prev => ({ ...prev, [docId]: false }));
    }
  };

  if (excelFiles.length === 0) {
    return null;
  }

  return (
    <div className="sheet-selector">
      <div className="sheet-selector-header">
        <h4>📊 Excel Files & Sheets</h4>
        <p className="sheet-selector-subtitle">Select pages to work with</p>
      </div>

      <div className="sheet-selector-list">
        {excelFiles.map(doc => (
          <div key={doc.id} className="sheet-document-item">
            <div
              className="sheet-document-header"
              onClick={() => handleDocumentClick(doc)}
              style={{
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 12px',
                backgroundColor: expandedDoc === doc.id ? '#f0f9ff' : '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '4px',
                marginBottom: '8px',
                transition: 'all 0.2s'
              }}
            >
              <span style={{ fontSize: '13px', fontWeight: 500 }}>
                {expandedDoc === doc.id ? '▼' : '▶'} {doc.name}
              </span>
              <span style={{ fontSize: '11px', color: '#6b7280' }}>
                {doc.type?.toUpperCase()}
              </span>
            </div>

            {expandedDoc === doc.id && (
              <div className="sheet-document-content">
                <div style={{ fontSize: '12px', color: '#4b5563', marginBottom: '12px' }}>
                  📄 Sheets available in this file
                </div>

                {error[doc.id] ? (
                  <div style={{ 
                    padding: '12px', 
                    background: '#fee2e2',
                    color: '#dc2626', 
                    fontSize: '12px',
                    borderRadius: '4px'
                  }}>
                    {error[doc.id]}
                  </div>
                ) : loading[doc.id] ? (
                  <div style={{ padding: '12px', color: '#6b7280', fontSize: '12px' }}>
                    Loading sheets...
                  </div>
                ) : sheets[doc.id]?.length > 0 ? (
                  <div className="sheet-list">
                    {sheets[doc.id].map(sheetName => (
                      <div
                        key={sheetName}
                        className="sheet-item"
                        onClick={() => handleSheetSelect(doc.id, sheetName, doc.fileObject, doc)}
                      >
                        <input
                          type="radio"
                          name={`sheet-${doc.id}`}
                          value={sheetName}
                          checked={selectedSheet[doc.id] === sheetName}
                          onChange={() => {}}
                          style={{ marginRight: '8px', cursor: 'pointer' }}
                        />
                        <span>{sheetName}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ padding: '12px', color: '#6b7280', fontSize: '12px' }}>
                    No sheets found
                  </div>
                )}

                {selectedSheet[doc.id] && headers[doc.id]?.length > 0 && (
                  <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #e5e7eb' }}>
                    <div style={{ fontSize: '12px', color: '#4b5563', marginBottom: '8px', fontWeight: 500 }}>
                      📋 Columns in "{selectedSheet[doc.id]}" ({headers[doc.id].length})
                    </div>
                    <div className="headers-list">
                      {headers[doc.id].map((header, idx) => (
                        <div
                          key={idx}
                          className="header-item"
                          title={header}
                        >
                          {header}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {loading[doc.id] && selectedSheet[doc.id] && (
                  <div style={{ 
                    marginTop: '12px', 
                    padding: '8px', 
                    background: '#eff6ff',
                    color: '#0369a1',
                    fontSize: '11px',
                    borderRadius: '4px',
                    border: '1px solid #bfdbfe'
                  }}>
                    Loading data from "{selectedSheet[doc.id]}"...
                  </div>
                )}

                {selectedSheet[doc.id] && sheetData[doc.id] && (
                  <div style={{ 
                    marginTop: '12px', 
                    padding: '8px', 
                    background: '#f0fdf4',
                    color: '#166534',
                    fontSize: '11px',
                    borderRadius: '4px',
                    border: '1px solid #bbf7d0'
                  }}>
                    ✓ Loaded {sheetData[doc.id].length} rows • Ready for AI analysis
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default SheetSelector;
