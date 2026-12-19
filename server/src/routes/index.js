const express = require('express');
const mongoose = require('mongoose');
const authRoutes = require('./authRoutes');
const projectRoutes = require('./projectRoutes');
const bugRoutes = require('./bugRoutes');
const dashboardRoutes = require('./dashboardRoutes');

const router = express.Router();

router.get('/health', (_req, res) => {
  const dbStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  res.json({
    success: true,
    service: 'BugTrail API',
    status: 'ok',
    database: dbStates[mongoose.connection.readyState] || 'unknown',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/projects', projectRoutes);
router.use('/bugs', bugRoutes);
router.use('/dashboard', dashboardRoutes);

module.exports = router;
