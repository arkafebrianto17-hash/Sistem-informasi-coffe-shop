const jwt = require('jsonwebtoken');
const pool = require('../config/db');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: 'Sesi login diperlukan. Silakan masuk terlebih dahulu.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'bianconero_secret');
    const [rows] = await pool.query(
      'SELECT id_pengguna, nama, username, role, status FROM Pengguna WHERE id_pengguna = ?',
      [decoded.id_pengguna]
    );

    if (!rows.length) {
      return res.status(401).json({ message: 'Pengguna tidak ditemukan.' });
    }

    const user = rows[0];
    if (user.status !== 'Aktif') {
      return res.status(403).json({ message: 'Akun Anda sedang dinonaktifkan. Hubungi Admin.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token tidak valid atau sudah kedaluwarsa.' });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Akses ditolak. Fitur ini khusus untuk role: ${allowedRoles.join(', ')}.`,
      });
    }
    next();
  };
}

module.exports = { authenticate, authorizeRoles };
