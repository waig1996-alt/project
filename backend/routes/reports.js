const express = require('express');
const router = express.Router();
const { generateReport } = require('../services/reportService');
const { authenticate } = require('../middleware/auth');

router.post('/generate', authenticate, (req, res) => {
  const { template, data } = req.body;
  if (!template || !data) return res.status(400).json({ error: 'template and data are required' });
  try {
    const result = generateReport(template, data);
    res.json({ report: result });
  } catch (err) {
    res.status(500).json({ error: 'Report generation failed' });
  }
});

module.exports = router;
