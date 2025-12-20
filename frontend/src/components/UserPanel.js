import React, { useState } from 'react';

function UserPanel({ users, setUsers, collapsed, setCollapsed }) {
  const [newUser, setNewUser] = useState('');

  const handleAddUser = () => {
    if (!newUser.trim()) return;
    setUsers([...users, newUser.trim()]);
    setNewUser('');
  };

  return (
    <div className={`panel left-panel ${collapsed ? 'collapsed' : ''}`}>
      <div className="panel-header">
        <h3>User Management</h3>
        <button
          className="collapse-btn"
          onClick={() => setCollapsed(!collapsed)}
          aria-label="Collapse left panel"
        >
          {collapsed ? '▶' : '◀'}
        </button>
      </div>

      <div className="section">
        <label htmlFor="newUser">Add User</label>
        <div className="row">
          <input
            id="newUser"
            type="text"
            placeholder="User name"
            value={newUser}
            onChange={(e) => setNewUser(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAddUser()}
            aria-label="New user name"
          />
          <button onClick={handleAddUser}>Add</button>
        </div>

        <ul className="user-list">
          {users.map((user, idx) => (
            <li key={idx}>{user}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default UserPanel;
