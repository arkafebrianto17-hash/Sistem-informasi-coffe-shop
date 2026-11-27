const express = require('express');
const pool = require('../config/db');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();
const VALID_STATUS = ['Tersedia', 'Terisi'];

// GET /api/meja
router.get('/', async (req, res) => {
  try {
    const { q = '', status_meja = '' } = req.query;
    let sql = 'SELECT id_meja, nomor_meja, qr_code, status_meja FROM Meja WHERE 1=1';
    const params = [];

    if (q.trim()) {
      sql += ' AND (nomor_meja LIKE ? OR qr_code LIKE ?)';
      params.push(`%${q.trim()}%`, `%${q.trim()}%`);
    }
    if (status_meja && VALID_STATUS.includes(status_meja)) {
      sql += ' AND status_meja = ?';
      params.push(status_meja);
    }

    sql += ' ORDER BY nomor_meja ASC';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error('Get meja error:', err);
    res.status(500).json({ message: 'Gagal mengambil data meja.' });
  }
});

// GET /api/meja/qr/:qr_code (Lookup meja dari scan QR)
router.get('/qr/:qr_code', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id_meja, nomor_meja, qr_code, status_meja FROM Meja WHERE qr_code = ?',
      [req.params.qr_code]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'QR Code meja tidak ditemukan.' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error('QR lookup error:', err);
    res.status(500).json({ message: 'Gagal membaca QR meja.' });
  }
});

// POST /api/meja (ADMIN only)
router.post('/', authenticate, authorizeRoles('ADMIN'), async (req, res) => {
  try {
    const { nomor_meja, qr_code, status_meja = 'Tersedia' } = req.body;
    if (!nomor_meja || !nomor_meja.trim()) {
      return res.status(400).json({ message: 'Nomor meja wajib diisi.' });
    }
    if (!VALID_STATUS.includes(status_meja)) {
      return res.status(400).json({ message: 'Status meja tidak valid.' });
    }

    const cleanNomor = nomor_meja.trim();
    const generatedQr =
      qr_code && qr_code.trim()
        ? qr_code.trim()
        : `BIANCONERO-${cleanNomor.toUpperCase().replace(/\s+/g, '-')}`;

    const [dup] = await pool.query(
      'SELECT id_meja FROM Meja WHERE nomor_meja = ? OR qr_code = ?',
      [cleanNomor, generatedQr]
    );
    if (dup.length) {
      return res.status(409).json({ message: 'Nomor meja atau QR Code sudah digunakan.' });
    }

    const [result] = await pool.query(
      'INSERT INTO Meja (nomor_meja, qr_code, status_meja) VALUES (?, ?, ?)',
      [cleanNomor, generatedQr, status_meja]
    );

    res.status(201).json({
      id_meja: result.insertId,
      nomor_meja: cleanNomor,
      qr_code: generatedQr,
      status_meja,
    });
  } catch (err) {
    console.error('Create meja error:', err);
    res.status(500).json({ message: 'Gagal menambahkan meja.' });
  }
});

// PUT /api/meja/:id (ADMIN only)
router.put('/:id', authenticate, authorizeRoles('ADMIN'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { nomor_meja, qr_code, status_meja } = req.body;

    const [existing] = await pool.query('SELECT * FROM Meja WHERE id_meja = ?', [id]);
    if (!existing.length) {
      return res.status(404).json({ message: 'Meja tidak ditemukan.' });
    }

    if (!nomor_meja || !nomor_meja.trim() || !qr_code || !qr_code.trim()) {
      return res.status(400).json({ message: 'Nomor meja dan QR Code wajib diisi.' });
    }
    if (!VALID_STATUS.includes(status_meja)) {
      return res.status(400).json({ message: 'Status meja tidak valid.' });
    }

    const [dup] = await pool.query(
      'SELECT id_meja FROM Meja WHERE (nomor_meja = ? OR qr_code = ?) AND id_meja != ?',
      [nomor_meja.trim(), qr_code.trim(), id]
    );
    if (dup.length) {
      return res.status(409).json({ message: 'Nomor meja atau QR Code sudah dipakai meja lain.' });
    }

    await pool.query(
      'UPDATE Meja SET nomor_meja = ?, qr_code = ?, status_meja = ? WHERE id_meja = ?',
      [nomor_meja.trim(), qr_code.trim(), status_meja, id]
    );

    res.json({
      id_meja: id,
      nomor_meja: nomor_meja.trim(),
      qr_code: qr_code.trim(),
      status_meja,
    });
  } catch (err) {
    console.error('Update meja error:', err);
    res.status(500).json({ message: 'Gagal memperbarui meja.' });
  }
});

// PATCH /api/meja/:id/status (ADMIN & KASIR)
router.patch('/:id/status', authenticate, authorizeRoles('ADMIN', 'KASIR'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status_meja } = req.body;
    if (!VALID_STATUS.includes(status_meja)) {
      return res.status(400).json({ message: 'Status meja harus Tersedia atau Terisi.' });
    }

    const [result] = await pool.query('UPDATE Meja SET status_meja = ? WHERE id_meja = ?', [
      status_meja,
      id,
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Meja tidak ditemukan.' });
    }

    res.json({ id_meja: id, status_meja });
  } catch (err) {
    console.error('Update meja status error:', err);
    res.status(500).json({ message: 'Gagal mengubah status meja.' });
  }
});

// DELETE /api/meja/:id (ADMIN only)
router.delete('/:id', authenticate, authorizeRoles('ADMIN'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [used] = await pool.query('SELECT COUNT(*) AS cnt FROM Pesanan WHERE id_meja = ?', [id]);
    if (used[0].cnt > 0) {
      return res.status(409).json({
        message: 'Meja memiliki riwayat pesanan di database sehingga tidak dapat dihapus.',
      });
    }

    const [result] = await pool.query('DELETE FROM Meja WHERE id_meja = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Meja tidak ditemukan.' });
    }

    res.json({ message: 'Meja berhasil dihapus.' });
  } catch (err) {
    console.error('Delete meja error:', err);
    res.status(500).json({ message: 'Gagal menghapus meja.' });
  }
});

module.exports = router;
