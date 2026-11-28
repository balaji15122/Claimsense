// [ClaimSense] Deps: express, helmet, cors, cookie-parser, express-rate-limit | Purpose: Configures security middleware, API routes, and error handling.
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const { apiLimiter } = require('./middleware/rateLimit');
const { errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth.routes');
const caseRoutes = require('./routes/case.routes');
const documentRoutes = require('./routes/document.routes');
const analysisRoutes = require('./routes/analysis.routes');
const reportRoutes = require('./routes/report.routes');
const accountRoutes = require('./routes/account.routes');

const app = express();

if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(
  helmet({
    contentSecurityPolicy: false
  })
);
app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    credentials: true
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', mockAi: env.MOCK_AI });
});

app.use('/api/auth', authRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/cases/:id/documents', documentRoutes);
app.use('/api/cases/:id/report', reportRoutes);
app.use('/api/cases/:id', analysisRoutes);
app.use('/api/me', accountRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use(errorHandler);

module.exports = app;
