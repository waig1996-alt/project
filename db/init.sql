-- Database initialization for TaskFlow
-- Version: v1.0

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  email VARCHAR(100),
  role VARCHAR(20) DEFAULT 'user',
  secret_token VARCHAR(100) DEFAULT 'debug-token-123',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  status VARCHAR(20) DEFAULT 'open',
  assignee_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Seed users (password: 'password123')
INSERT INTO users (username, password_hash, role) VALUES
('admin', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'admin'),
('user1', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'user'),
('user2', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'user');

-- Seed tasks (with XSS payload for demonstration)
INSERT INTO tasks (title, description, status, assignee_id) VALUES
('Setup CI/CD pipeline', 'Configure GitLab CI for automated deployments', 'done', 1),
('Fix login page', 'The login page needs a better design', 'open', 2),
('Security review', '<img src=x onerror=alert("XSS")>Review access controls for all API endpoints', 'open', 1),
('Add rate limiting', 'Implement rate limiting for auth endpoints to prevent brute force', 'open', 2),
('Update dependencies', 'Update all npm packages to latest versions', 'open', 3);
