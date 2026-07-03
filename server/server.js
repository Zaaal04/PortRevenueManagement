require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const { initDatabase } = require('./config/db');

const authRoutes = require('./routes/auth.routes');
const dataRoutes = require('./routes/data.routes');
const adminRoutes = require('./routes/admin.routes');
const securityRoutes = require('./routes/security.routes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Diagnostic client error logger
app.post('/api/log-error', (req, res) => {
  console.error('=== CLIENT-SIDE RUNTIME ERROR ===');
  console.error('Message:', req.body.message);
  console.error('Source:', req.body.source);
  console.error('Line:', req.body.lineno, 'Col:', req.body.colno);
  console.error('Stack Trace:', req.body.error);
  console.error('=================================');
  res.json({ logged: true });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/data', dataRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/security', securityRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// Initialize DB and start
initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`CoPA Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Database initialization failed:', err);
    process.exit(1);
  });
