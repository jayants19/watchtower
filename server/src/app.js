const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const logRoutes = require('./routes/logRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const statsRoutes = require('./routes/statsRoutes');
const app = express();
const ruleRoutes = require('./routes/ruleRoutes');
const alertRoutes = require('./routes/alertRoutes');

app.use(helmet());
const allowedOrigins = (
  process.env.CLIENT_URL || 'http://localhost:5173'
).split(',');

app.use(cors({
  origin: allowedOrigins,
}));
app.use(express.json({ limit: '100kb' }));
app.use('/api/stats', statsRoutes);
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/logs', logRoutes);
app.use('/api/rules', ruleRoutes);
app.use('/api/alerts', alertRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
