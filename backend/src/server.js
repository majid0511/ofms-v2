require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { testConnection } = require('./config/database');
const routes = require('./routes/index');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api', routes);

app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// ============================================
// Daily scheduler: WA jatuh tempo reminder
// Runs setiap hari pukul 08:00 WIB
// ============================================
function scheduleDailyAt(hour, minute, fn) {
  const now = new Date();
  const next = new Date();
  next.setHours(hour, minute, 0, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  const msToNext = next - now;

  console.log(`[Scheduler] WA reminder dijadwalkan dalam ${Math.round(msToNext / 60000)} menit`);
  setTimeout(() => {
    fn();
    setInterval(fn, 24 * 60 * 60 * 1000); // tiap 24 jam
  }, msToNext);
}

const start = async () => {
  await testConnection();
  app.listen(PORT, () => {
    console.log(`🚀 OFMS Backend running on http://localhost:${PORT}`);
    console.log(`📋 API Base URL: http://localhost:${PORT}/api`);
  });

  // Start WA scheduler
  const { runDueReminder } = require('./utils/waNotif');
  scheduleDailyAt(8, 0, runDueReminder);
};

start();
