import React, { useState } from 'react';
import Login from './components/Login';
import TaskList from './components/TaskList';
import TaskDetail from './components/TaskDetail';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [selectedTask, setSelectedTask] = useState(null);

  const handleLogin = (t) => {
    setToken(t);
    localStorage.setItem('token', t);
  };

  const handleLogout = () => {
    setToken(null);
    setSelectedTask(null);
    localStorage.removeItem('token');
  };

  if (!token) return <Login onLogin={handleLogin} />;

  return (
    <div>
      <header style={{ padding: '10px 20px', background: '#f0f0f0', display: 'flex', justifyContent: 'space-between' }}>
        <h1>TaskFlow</h1>
        <button onClick={handleLogout}>Logout</button>
      </header>
      <div style={{ display: 'flex', padding: '20px' }}>
        <div style={{ flex: 1 }}>
          <TaskList token={token} onSelectTask={setSelectedTask} />
        </div>
        <div style={{ flex: 2, paddingLeft: '20px' }}>
          {selectedTask && <TaskDetail task={selectedTask} />}
        </div>
      </div>
    </div>
  );
}

export default App;
