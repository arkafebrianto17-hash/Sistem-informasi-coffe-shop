const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const menuRoutes = require('./routes/menuRoutes');
const mejaRoutes = require('./routes/mejaRoutes');
const pesananRoutes = require('./routes/pesananRoutes');
const transaksiRoutes = require('./routes/transaksiRoutes');
const laporanRoutes = require('./routes/laporanRoutes');
const { initDatabase } = require('./config/seed');
const { MENU_UPLOAD_DIR } = require('./utils/menuMedia');

const app = express();
const PORT = Number(process.env.PORT || 5000);
const FRONTEND_DIST = path.resolve(__dirname, '../../frontend/dist');
const IS_PRODUCTION = process.env.NODE_ENV === 'production' || process.env.NETLIFY === 'true';

if (IS_PRODUCTION && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be configured in production.');
}

app.use(
  cors({
    origin: process.env.CLIENT_URL || process.env.URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());
app.use('/uploads', express.static(path.dirname(MENU_UPLOAD_DIR)));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'BIANCONERO Coffee Corner API' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/meja', mejaRoutes);
app.use('/api/pesanan', pesananRoutes);
app.use('/api/transaksi', transaksiRoutes);
app.use('/api/laporan', laporanRoutes);

if (IS_PRODUCTION) {
  app.use(express.static(FRONTEND_DIST));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) return next();
    res.sendFile(path.join(FRONTEND_DIST, 'index.html'), (err) => {
      if (err) next(err);
    });
  });
}

app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ message: err.message || 'Terjadi kesalahan pada server.' });
});

initDatabase({ closeAfter: true })
  .then(() => {
    app.listen(PORT, () => {
      console.log(`BIANCONERO API berjalan di http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Gagal menginisialisasi database:', err);
    process.exit(1);
  });
