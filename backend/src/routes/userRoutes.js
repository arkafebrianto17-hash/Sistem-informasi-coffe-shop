const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();
const VALID_ROLES = ['ADMIN', 'KASIR', 'BARISTA', 'PELANGGAN'];
const VALID_STATUS = ['Aktif', 'Nonaktif'];

router.use(authenticate, authorizeRoles('ADMIN'));

// GET /api/users
router.get('/', async (req, res) => {
  try {
    const { q = '', role = '', status = '' } = req.query;
    let sql = 'SELECT id_pengguna, nama, username, role, status FROM Pengguna WHERE 1=1';
    const params = [];

    if (q.trim()) {
      sql += ' AND (nama LIKE ? OR username LIKE ?)';
      params.push(`%${q.trim()}%`, `%${q.trim()}%`);
    }
    if (role && VALID_ROLES.includes(role)) {
      sql += ' AND role = ?';
      params.push(role);
    }
    if (status && VALID_STATUS.includes(status)) {
      sql += ' AND status = ?';
      params.push(status);
    }

    sql += ' ORDER BY id_pengguna DESC';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error('Get users error:', err);
    res.status(500).json({ message: 'Gagal mengambil data pengguna.' });
  }
});

// POST /api/users
router.post('/', async (req, res) => {
  try {
    const { nama, username, password, role, status = 'Aktif' } = req.body;
    if (!nama || !nama.trim() || !username || !username.trim() || !password) {
      return res.status(400).json({ message: 'Nama, username, dan password wajib diisi.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password minimal 6 karakter.' });
    }
    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ message: 'Role tidak valid.' });
    }
    if (!VALID_STATUS.includes(status)) {
      return res.status(400).json({ message: 'Status tidak valid.' });
    }

    const [dup] = await pool.query('SELECT id_pengguna FROM Pengguna WHERE username = ?', [
      username.trim(),
    ]);
    if (dup.length) {
      return res.status(409).json({ message: 'Username sudah terdaftar.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO Pengguna (nama, username, password_hash, role, status) VALUES (?, ?, ?, ?, ?)',
      [nama.trim(), username.trim(), hash, role, status]
    );

    res.status(201).json({
      id_pengguna: result.insertId,
      nama: nama.trim(),
      username: username.trim(),
      role,
      status,
    });
  } catch (err) {
    console.error('Create user error:', err);
    res.status(500).json({ message: 'Gagal menambahkan pengguna.' });
  }
});

// PUT /api/users/:id
router.put('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { nama, username, password, role, status } = req.body;

    const [existing] = await pool.query('SELECT * FROM Pengguna WHERE id_pengguna = ?', [id]);
    if (!existing.length) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    }

    if (!nama || !nama.trim() || !username || !username.trim()) {
      return res.status(400).json({ message: 'Nama dan username wajib diisi.' });
    }
    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ message: 'Role tidak valid.' });
    }
    if (!VALID_STATUS.includes(status)) {
      return res.status(400).json({ message: 'Status tidak valid.' });
    }

    const [dup] = await pool.query(
      'SELECT id_pengguna FROM Pengguna WHERE username = ? AND id_pengguna != ?',
      [username.trim(), id]
    );
    if (dup.length) {
      return res.status(409).json({ message: 'Username sudah dipakai pengguna lain.' });
    }

    if (password && password.length > 0) {
      if (password.length < 6) {
        return res.status(400).json({ message: 'Password baru minimal 6 karakter.' });
      }
      const hash = await bcrypt.hash(password, 10);
      await pool.query(
        'UPDATE Pengguna SET nama = ?, username = ?, password_hash = ?, role = ?, status = ? WHERE id_pengguna = ?',
        [nama.trim(), username.trim(), hash, role, status, id]
      );
    } else {
      await pool.query(
        'UPDATE Pengguna SET nama = ?, username = ?, role = ?, status = ? WHERE id_pengguna = ?',
        [nama.trim(), username.trim(), role, status, id]
      );
    }

    res.json({ id_pengguna: id, nama: nama.trim(), username: username.trim(), role, status });
  } catch (err) {
    console.error('Update user error:', err);
    res.status(500).json({ message: 'Gagal memperbarui pengguna.' });
  }
});

// DELETE /api/users/:id
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (id === req.user.id_pengguna) {
      return res.status(400).json({ message: 'Anda tidak dapat menghapus akun yang sedang digunakan.' });
    }

    const [orders] = await pool.query(
      'SELECT COUNT(*) AS cnt FROM Pesanan WHERE id_pengguna = ?',
      [id]
    );
    if (orders[0].cnt > 0) {
      return res.status(409).json({
        message: 'Pengguna memiliki riwayat pesanan di database. Ubah status menjadi Nonaktif sebagai gantinya.',
      });
    }

    const [result] = await pool.query('DELETE FROM Pengguna WHERE id_pengguna = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    }

    res.json({ message: 'Pengguna berhasil dihapus.' });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ message: 'Gagal menghapus pengguna.' });
  }
});

module.exports = router;
