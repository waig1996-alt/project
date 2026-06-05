import React, { useState, useEffect } from 'react';
import axios from 'axios';

function TaskList({ token, onSelectTask }) {
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    axios.get('/api/tasks', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setTasks(res.data))
      .catch(err => console.error('Failed to fetch tasks', err));
  }, [token]);

  return (
    <div>
      <h2>Tasks</h2>
      {tasks.map(task => (
        <div key={task.id} onClick={() => onSelectTask(task)}
          style={{ cursor: 'pointer', padding: '10px', margin: '5px 0', background: '#f8f8f8', borderRadius: '4px' }}>
          <strong>{task.title}</strong>
          <span style={{ marginLeft: '10px', color: task.status === 'done' ? 'green' : 'orange' }}>[{task.status}]</span>
        </div>
      ))}
    </div>
  );
}

export default TaskList;
