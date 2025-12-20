import React, { useState } from 'react';

function SessionPanel({ sessions, onSave, onLoad, currentSession }) {
  const [sessionName, setSessionName] = useState('');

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
    </div>
  );
}

export default SessionPanel;
