import React from 'react';

/* V02: CWE-79 - XSS через dangerouslySetInnerHTML */
function TaskDetail({ task }) {
  return (
    <div>
      <h2>{task.title}</h2>
      <p><strong>Status:</strong> {task.status}</p>
      <p><strong>Created:</strong> {task.created_at}</p>
      <div dangerouslySetInnerHTML={{ __html: task.description }} />
    </div>
  );
}

export default TaskDetail;
