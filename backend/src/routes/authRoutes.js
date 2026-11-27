const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !username.trim() || !password) {
      return res.status(400).json({ message: 'Username dan password wajib diisi.' });
    }

    const [rows] = await pool.query(
      'SELECT id_pengguna, nama, username, password_hash, role, status FROM Pengguna WHERE username = ?',
      [username.trim()]
    );

    if (!rows.length) {
      return res.status(401).json({ message: 'Username atau password salah.' });
    }

    const user = rows[0];
    if (user.status !== 'Aktif') {
      return res.status(403).json({ message: 'Akun Anda berstatus Nonaktif. Hubungi Admin.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ message: 'Username atau password salah.' });
    }

    const token = jwt.sign(
      { id_pengguna: user.id_pengguna, role: user.role },
      process.env.JWT_SECRET || 'bianconero_secret',
      { expiresIn: '12h' }
    );

    res.json({
      token,
      user: {
        id_pengguna: user.id_pengguna,
        nama: user.nama,
        username: user.username,
        role: user.role,
        status: user.status,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Terjadi kesalahan saat proses login.' });
  }
});

// POST /api/auth/register (Registrasi akun PELANGGAN)
router.post('/register', async (req, res) => {
  try {
    const { nama, username, password } = req.body;
    if (!nama || !nama.trim() || !username || !username.trim() || !password) {
      return res.status(400).json({ message: 'Nama, username, dan password wajib diisi.' });
    }
    if (username.trim().length < 3) {
      return res.status(400).json({ message: 'Username minimal 3 karakter.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password minimal 6 karakter.' });
    }

    const [existing] = await pool.query('SELECT id_pengguna FROM Pengguna WHERE username = ?', [
      username.trim(),
    ]);
    if (existing.length) {
      return res.status(409).json({ message: 'Username sudah digunakan.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO Pengguna (nama, username, password_hash, role, status) VALUES (?, ?, ?, "PELANGGAN", "Aktif")',
      [nama.trim(), username.trim(), passwordHash]
    );

    const user = {
      id_pengguna: result.insertId,
      nama: nama.trim(),
      username: username.trim(),
      role: 'PELANGGAN',
      status: 'Aktif',
    };

    const token = jwt.sign(
      { id_pengguna: user.id_pengguna, role: user.role },
      process.env.JWT_SECRET || 'bianconero_secret',
      { expiresIn: '12h' }
    );

    res.status(201).json({ token, user });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ message: 'Gagal mendaftarkan akun pelanggan.' });
  }
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
