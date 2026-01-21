import React, { useState, useRef, useEffect } from 'react';
import aiService from '../services/aiService';
import documentService from '../services/documentService';
import SheetSelector from './SheetSelector';
import DataPreviewPanel from './DataPreviewPanel';
import './ChatPanel.css';

function ChatPanel({ defects, projects, collapsed, setCollapsed, uploadedDocuments, documentRefreshTrigger }) {
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'assistant',
      content: 'Hello! 👋 I can help you analyze your defect and project data. Upload some data and ask me questions like "What are the top defect severities?" or "Create a chart showing defects by status".',
      timestamp: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [chartConfig, setChartConfig] = useState(null);
  const [selectedSheet, setSelectedSheet] = useState(null); // Track selected Excel sheet
  const [selectedSheetData, setSelectedSheetData] = useState(null); // Store selected sheet data rows
  const [selectedSheetHeaders, setSelectedSheetHeaders] = useState(null); // Store selected sheet column headers
  const [dbDocuments, setDbDocuments] = useState([]); // Store documents from database
  const [loadingDocs, setLoadingDocs] = useState(false); // Loading state for documents
  const messagesEndRef = useRef(null);
  const panelRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load documents from database on component mount
  useEffect(() => {
    const loadDocuments = async () => {
      setLoadingDocs(true);
      try {
        const docs = await documentService.getUserDocuments('default-user');
        setDbDocuments(docs);
        console.log('Loaded documents from database:', docs);
      } catch (error) {
        console.error('Error loading documents:', error);
      } finally {
        setLoadingDocs(false);
      }
    };

    loadDocuments();
  }, []);

  // Refresh documents when documentRefreshTrigger changes
  useEffect(() => {
    if (documentRefreshTrigger > 0) {
      refreshDocuments();
    }
  }, [documentRefreshTrigger]);

  // Refresh documents from database
  const refreshDocuments = async () => {
    setLoadingDocs(true);
    try {
      const docs = await documentService.getUserDocuments('default-user');
      setDbDocuments(docs);
      console.log('Documents refreshed:', docs);
    } catch (error) {
      console.error('Error refreshing documents:', error);
    } finally {
      setLoadingDocs(false);
    }
  };

  // Set data context when defects change
  useEffect(() => {
    if (defects && defects.length > 0) {
      aiService.setDataContext(defects, 'defects');
      console.log('ChatPanel: Set defect context with', defects.length, 'defects');
    } else if (projects && projects.length > 0) {
      aiService.setDataContext(projects, 'projects');
      console.log('ChatPanel: Set project context with', projects.length, 'projects');
    }
  }, [defects, projects]);

  const handleSheetSelect = (sheetInfo) => {
    console.log('Sheet selected:', sheetInfo);
    setSelectedSheet(sheetInfo);
    setSelectedSheetData(sheetInfo.data || null);
    setSelectedSheetHeaders(sheetInfo.headers || null);
    
    // Update AI data context with document data
    if (sheetInfo.data && sheetInfo.data.length > 0) {
      aiService.setDataContext(sheetInfo.data, 'document');
      console.log('ChatPanel: Set document context with', sheetInfo.data.length, 'rows from sheet:', sheetInfo.sheetName);
    }
    
    // Add a notification to chat about selected sheet
    const notificationMessage = {
      id: messages.length + 1,
      role: 'system',
      content: `📊 Selected sheet: "${sheetInfo.sheetName}" with ${sheetInfo.headers?.length || 0} columns and ${sheetInfo.data?.length || 0} rows`,
      timestamp: new Date(),
      isNotification: true
    };
    setMessages(prev => [...prev, notificationMessage]);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    // Log current data context
    console.log('Sending message with data context:', {
      hasDefects: defects?.length > 0,
      defectsCount: defects?.length || 0,
      hasProjects: projects?.length > 0,
      projectsCount: projects?.length || 0,
      selectedSheet: selectedSheet
    });

    // Add user message to chat
    const userMessage = {
      id: messages.length + 1,
      role: 'user',
      content: inputValue,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setLoading(true);
    setError(null);
    setChartConfig(null);

    try {
      // Check if user is asking for headers (token-efficient)
      const isHeadersRequest = /header|column|field|name|what.*data|structure/i.test(inputValue);
      
      // Check if user is asking for a chart
      const isChartRequest = /chart|graph|visuali|plot|create.*graph|show.*chart/i.test(inputValue);
      
      let response;
      
      if (isHeadersRequest && (defects?.length > 0 || projects?.length > 0)) {
        // Use efficient headers method that doesn't send all data
        const dataToAnalyze = defects?.length > 0 ? defects : projects;
        response = await aiService.listHeaders(dataToAnalyze);
      } else if (isChartRequest) {
        response = await aiService.chat(inputValue);
        
        // Try to extract and parse chart configuration
        try {
          const jsonMatch = response.match(/\{[\s\S]*?\}/);
          if (jsonMatch) {
            const config = JSON.parse(jsonMatch[0]);
            if (config.type === 'chart') {
              setChartConfig(config);
            }
          }
        } catch (e) {
          // Chart extraction failed, just show the text response
        }
      } else {
        response = await aiService.chat(inputValue);
      }

      const assistantMessage = {
        id: messages.length + 2,
        role: 'assistant',
        content: response,
        timestamp: new Date(),
        chartConfig: chartConfig
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      setError(err.message);
      const errorMessage = {
        id: messages.length + 2,
        role: 'assistant',
        content: `Error: ${err.message}`,
        timestamp: new Date(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = () => {
    aiService.clearHistory();
    setMessages([
      {
        id: 1,
        role: 'assistant',
        content: 'Chat cleared. Ready to help! 👋',
        timestamp: new Date()
      }
    ]);
    setChartConfig(null);
  };

  const handleAnalyzeData = async () => {
    if (!defects || defects.length === 0) {
      setError('No defect data available. Upload a CSV or Excel file first.');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      const analysis = await aiService.analyzeData(defects, 'defects');
      const assistantMessage = {
        id: messages.length + 1,
        role: 'assistant',
        content: analysis,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const hasData = defects && defects.length > 0;

  return (
    <div 
      ref={panelRef}
      className={`chat-panel ${collapsed ? 'collapsed' : ''}`}
    >
      {/* Header */}
      <div className="chat-header">
        <button 
          className="collapse-btn"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          {collapsed ? '▶' : '▼'} AI Data Analyst
        </button>
        
        {!collapsed && (
          <div className="chat-controls">
            {hasData && (
              <button 
                className="analyze-btn"
                onClick={handleAnalyzeData}
                disabled={loading}
                title="Run AI analysis on current data"
              >
                🤖 Analyze
              </button>
            )}
            <button 
              className="clear-btn"
              onClick={handleClearChat}
              disabled={loading}
              title="Clear chat history"
            >
              🗑️ Clear
            </button>
          </div>
        )}
      </div>

      {!collapsed && (
        <div className="chat-container">
          {/* Database Documents List */}
          {dbDocuments.length > 0 && (
            <div style={{
              marginBottom: '16px',
              padding: '12px',
              backgroundColor: '#f0f9ff',
              border: '1px solid #bfdbfe',
              borderRadius: '6px',
              fontSize: '13px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div style={{ fontWeight: '600', color: '#0369a1' }}>
                  📊 Documents in Database ({dbDocuments.length})
                </div>
                <button
                  onClick={refreshDocuments}
                  disabled={loadingDocs}
                  style={{
                    padding: '4px 10px',
                    backgroundColor: '#0284c7',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: loadingDocs ? 'not-allowed' : 'pointer',
                    fontSize: '11px',
                    fontWeight: '500',
                    opacity: loadingDocs ? 0.6 : 1
                  }}
                >
                  🔄 Refresh
                </button>
              </div>

              {/* Document Type Summary */}
              <div style={{ 
                display: 'flex', 
                gap: '8px', 
                marginBottom: '10px',
                flexWrap: 'wrap'
              }}>
                {(() => {
                  const defectCount = dbDocuments.filter(d => d.fileType === 'defect').length;
                  const projectCount = dbDocuments.filter(d => d.fileType === 'project').length;
                  const otherCount = dbDocuments.filter(d => !d.fileType || (d.fileType !== 'defect' && d.fileType !== 'project')).length;
                  
                  return (
                    <>
                      {defectCount > 0 && (
                        <div style={{
                          padding: '4px 10px',
                          backgroundColor: '#fee2e2',
                          color: '#991b1b',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontWeight: '500'
                        }}>
                          🔴 Defects: {defectCount}
                        </div>
                      )}
                      {projectCount > 0 && (
                        <div style={{
                          padding: '4px 10px',
                          backgroundColor: '#dbeafe',
                          color: '#0c2340',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontWeight: '500'
                        }}>
                          🔵 Projects: {projectCount}
                        </div>
                      )}
                      {otherCount > 0 && (
                        <div style={{
                          padding: '4px 10px',
                          backgroundColor: '#f3e8ff',
                          color: '#581c87',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontWeight: '500'
                        }}>
                          🟣 Other: {otherCount}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '140px', overflowY: 'auto' }}>
                {dbDocuments.map((doc) => (
                  <div
                    key={doc.id}
                    onClick={() => {
                      console.log('Document selected:', doc);
                      // Can add selection logic here
                    }}
                    style={{
                      padding: '8px 10px',
                      backgroundColor: 'white',
                      border: '1px solid #e0e7ff',
                      borderRadius: '4px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '12px',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      ':hover': {
                        backgroundColor: '#f8fafc',
                        borderColor: '#0284c7'
                      }
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#f8fafc';
                      e.currentTarget.style.borderColor = '#0284c7';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'white';
                      e.currentTarget.style.borderColor = '#e0e7ff';
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: '500' }}>📄 {doc.name}</div>
                      <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>
                        {doc.fileType === 'defect' ? '🔴' : doc.fileType === 'project' ? '🔵' : '🟣'} {doc.fileType?.toUpperCase()} • {doc.type?.toUpperCase()}
                      </div>
                    </div>
                    <div style={{
                      padding: '4px 8px',
                      backgroundColor: '#f3f4f6',
                      borderRadius: '3px',
                      fontSize: '11px',
                      color: '#4b5563',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#e5e7eb';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#f3f4f6';
                    }}>
                      Select
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {loadingDocs && (
            <div style={{
              marginBottom: '16px',
              padding: '12px',
              backgroundColor: '#f3f4f6',
              borderRadius: '6px',
              fontSize: '13px',
              color: '#6b7280',
              textAlign: 'center'
            }}>
              ⏳ Loading documents from database...
            </div>
          )}

          {/* Data Preview Panel - Display uploaded document */}
          {selectedSheetData && selectedSheetHeaders && (
            <DataPreviewPanel 
              selectedSheetData={selectedSheetData}
              headers={selectedSheetHeaders}
            />
          )}

          {/* Messages */}
          <div className="messages-area">
            {messages.map((msg) => (
              <div key={msg.id} className={`message ${msg.role} ${msg.isError ? 'error' : ''} ${msg.isNotification ? 'system' : ''}`}>
                {msg.role !== 'system' && (
                  <div className="message-avatar">
                    {msg.role === 'user' ? '👤' : '🤖'}
                  </div>
                )}
                <div className="message-content">
                  <p>{msg.content}</p>
                  {msg.chartConfig && (
                    <div className="chart-preview">
                      <div className="chart-info">
                        <strong>{msg.chartConfig.title}</strong>
                        <small>Chart Type: {msg.chartConfig.chartType}</small>
                      </div>
                      <pre>{JSON.stringify(msg.chartConfig.data, null, 2)}</pre>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="message assistant loading">
                <div className="message-avatar">🤖</div>
                <div className="message-content">
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Error message */}
          {error && (
            <div className="error-message">
              <strong>⚠️ Error:</strong> {error}
            </div>
          )}

          {/* Sheet Selector for Excel files */}
          <SheetSelector 
            uploadedDocuments={uploadedDocuments}
            onSheetSelect={handleSheetSelect}
          />

          {/* Data info */}
          {hasData && (
            <div className="data-info">
              📊 {defects.length} defects loaded - Ready for analysis
            </div>
          )}

          {/* Input area */}
          <form onSubmit={handleSendMessage} className="input-area">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask me anything about your data... (e.g., 'Create a chart showing defects by severity')"
              disabled={loading}
              className="message-input"
            />
            <button 
              type="submit" 
              disabled={loading || !inputValue.trim()}
              className="send-btn"
            >
              {loading ? '⏳' : '📤'}
            </button>
          </form>

          {/* Help text */}
          <div className="help-text">
            💡 Try asking: "Analyze the data", "Show defects by severity", "Create a trend chart"
          </div>
        </div>
      )}
    </div>
  );
}

export default ChatPanel;
