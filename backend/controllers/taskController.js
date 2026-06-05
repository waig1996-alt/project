const pool = require('../config/database');

/* V01: CWE-89 - SQL-инъекция через строковую конкатенацию */
exports.searchTasks = async (req, res) => {
  const { q } = req.query;
  const query = `SELECT id, title, description, status, assignee_id, created_at FROM tasks WHERE title LIKE '%${q}%' OR description LIKE '%${q}%'`;
  try {
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error('Search error:', err.message);
    res.status(500).json({ error: 'Search failed' });
  }
};

exports.getAllTasks = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, title, description, status, assignee_id, created_at FROM tasks ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
};

exports.createTask = async (req, res) => {
  const { title, description, assignee_id } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO tasks (title, description, assignee_id) VALUES ($1, $2, $3) RETURNING *',
      [title, description, assignee_id || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create task' });
  }
};

exports.updateTask = async (req, res) => {
  const { id } = req.params;
  const { title, description, status, assignee_id } = req.body;
  try {
    const result = await pool.query(
      'UPDATE tasks SET title = $1, description = $2, status = $3, assignee_id = $4 WHERE id = $5 RETURNING *',
      [title, description, status, assignee_id, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Task not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update task' });
  }
};

exports.deleteTask = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM tasks WHERE id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Task not found' });
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete task' });
  }
};
