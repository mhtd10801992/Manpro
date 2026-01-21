import React, { useState, useEffect } from 'react';
import documentService from '../services/documentService';
import './DocumentsManager.css';

function DocumentsManager() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const docs = await documentService.getUserDocuments('default-user');
      setDocuments(docs);
    } catch (error) {
      console.error('Error loading documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDocument = async (docId, docName) => {
    if (window.confirm(`Delete "${docName}"?`)) {
      try {
        await documentService.deleteDocumentReference(docId);
        setDocuments(prev => prev.filter(d => d.id !== docId));
      } catch (error) {
        console.error('Error deleting document:', error);
        alert('Failed to delete document');
      }
    }
  };

  const filteredDocs = documents.filter(doc => {
    const matchesType = filterType === 'all' || doc.fileType === filterType;
    const matchesSearch = doc.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesType && matchesSearch;
  });

  const stats = {
    total: documents.length,
    defects: documents.filter(d => d.fileType === 'defect').length,
    projects: documents.filter(d => d.fileType === 'project').length,
    other: documents.filter(d => !d.fileType || (d.fileType !== 'defect' && d.fileType !== 'project')).length
  };

  return (
    <div className="documents-manager">
      <div className="documents-header">
        <h2>📚 Documents Manager</h2>
        <p>Manage all your uploaded documents</p>
      </div>

      {/* Statistics */}
      <div className="documents-stats">
        <div className="stat-card total">
          <div className="stat-number">{stats.total}</div>
          <div className="stat-label">Total Documents</div>
        </div>
        <div className="stat-card defects">
          <div className="stat-number">{stats.defects}</div>
          <div className="stat-label">Defect Files</div>
        </div>
        <div className="stat-card projects">
          <div className="stat-number">{stats.projects}</div>
          <div className="stat-label">Project Files</div>
        </div>
        <div className="stat-card other">
          <div className="stat-number">{stats.other}</div>
          <div className="stat-label">Other Files</div>
        </div>
      </div>

      {/* Controls */}
      <div className="documents-controls">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search documents..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-buttons">
          <button
            className={`filter-btn ${filterType === 'all' ? 'active' : ''}`}
            onClick={() => setFilterType('all')}
          >
            All ({documents.length})
          </button>
          <button
            className={`filter-btn ${filterType === 'defect' ? 'active' : ''}`}
            onClick={() => setFilterType('defect')}
          >
            🔴 Defects ({stats.defects})
          </button>
          <button
            className={`filter-btn ${filterType === 'project' ? 'active' : ''}`}
            onClick={() => setFilterType('project')}
          >
            🔵 Projects ({stats.projects})
          </button>
          {stats.other > 0 && (
            <button
              className={`filter-btn ${filterType === 'other' ? 'active' : ''}`}
              onClick={() => setFilterType('other')}
            >
              🟣 Other ({stats.other})
            </button>
          )}
        </div>

        <button className="refresh-btn" onClick={loadDocuments} disabled={loading}>
          🔄 Refresh
        </button>
      </div>

      {/* Documents List */}
      <div className="documents-container">
        {loading ? (
          <div className="loading">⏳ Loading documents...</div>
        ) : filteredDocs.length > 0 ? (
          <div className="documents-table">
            <div className="table-header">
              <div className="col-name">Document Name</div>
              <div className="col-type">Type</div>
              <div className="col-format">Format</div>
              <div className="col-date">Uploaded</div>
              <div className="col-actions">Actions</div>
            </div>
            {filteredDocs.map((doc) => (
              <div key={doc.id} className="table-row">
                <div className="col-name">
                  <div className="doc-name">📄 {doc.name}</div>
                </div>
                <div className="col-type">
                  <span className={`type-badge ${doc.fileType}`}>
                    {doc.fileType === 'defect' ? '🔴 Defect' : doc.fileType === 'project' ? '🔵 Project' : '🟣 Other'}
                  </span>
                </div>
                <div className="col-format">
                  <span className="format-badge">.{doc.type?.toUpperCase()}</span>
                </div>
                <div className="col-date">
                  {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString() : '-'}
                </div>
                <div className="col-actions">
                  <button
                    className="btn-delete"
                    onClick={() => handleDeleteDocument(doc.id, doc.name)}
                    title="Delete document"
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <div className="empty-title">
              {searchTerm ? 'No documents found' : 'No documents yet'}
            </div>
            <div className="empty-desc">
              {searchTerm 
                ? 'Try adjusting your search terms'
                : 'Upload documents from the Session Panel to get started'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DocumentsManager;
