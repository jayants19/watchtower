require('dotenv').config();
const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const { init } = require('./socket');
const { detectAnomalies } = require('./services/anomalyService');

const PORT = process.env.PORT || 5000;
const ANOMALY_INTERVAL_MS = (Number(process.env.ANOMALY_INTERVAL_SECONDS) || 15) * 1000;

connectDB().then(() => {
  const server = http.createServer(app);
  init(server);
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));

  setInterval(() => {
    detectAnomalies().catch((err) => console.error('Anomaly detection failed:', err.message));
  }, ANOMALY_INTERVAL_MS);
});