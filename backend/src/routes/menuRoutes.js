const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const pool = require('../config/db');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const {
  MENU_UPLOAD_DIR,
  ensureMenuUploadDir,
  getMenuPhotoUrl,
  removeMenuPhotos,
} = require('../utils/menuMedia');

const router = express.Router();
const VALID_KATEGORI = ['Bianconero Coffee', 'Black Coffee', 'Non Coffee', 'Bianco Snack'];
const VALID_STATUS = ['Aktif', 'Nonaktif'];

ensureMenuUploadDir();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, MENU_UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '.jpg').toLowerCase() || '.jpg';
    cb(null, `tmp_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!allowed.includes(ext)) {
      return cb(new Error('Format gambar harus JPG, PNG, atau WEBP.'));
    }
    cb(null, true);
  },
});

function attachPhoto(row) {
  return {
    ...row,
    harga_jual: Number(row.harga_jual),
    foto_url: getMenuPhotoUrl(row.id_menu, row.nama_menu, row.kategori),
  };
}

// GET /api/menu (dapat diakses halaman pelanggan & staff)
router.get('/', async (req, res) => {
  try {
    const { q = '', kategori = '', status_menu = '' } = req.query;
    let sql = 'SELECT id_menu, nama_menu, kategori, harga_jual, status_menu FROM Menu WHERE 1=1';
    const params = [];

    if (q.trim()) {
      sql += ' AND nama_menu LIKE ?';
      params.push(`%${q.trim()}%`);
    }
    if (kategori && VALID_KATEGORI.includes(kategori)) {
      sql += ' AND kategori = ?';
      params.push(kategori);
    }
    if (status_menu && VALID_STATUS.includes(status_menu)) {
      sql += ' AND status_menu = ?';
      params.push(status_menu);
    }

    sql += ' ORDER BY FIELD(kategori, "Bianconero Coffee", "Black Coffee", "Non Coffee", "Bianco Snack"), id_menu ASC';
    const [rows] = await pool.query(sql, params);
    res.json(rows.map(attachPhoto));
  } catch (err) {
    console.error('Get menu error:', err);
    res.status(500).json({ message: 'Gagal mengambil data menu.' });
  }
});

// POST /api/menu (ADMIN only)
router.post('/', authenticate, authorizeRoles('ADMIN'), upload.single('foto'), async (req, res) => {
  try {
    const { nama_menu, kategori, harga_jual, status_menu = 'Aktif' } = req.body;
    const harga = Number(harga_jual);

    if (!nama_menu || !nama_menu.trim()) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Nama menu wajib diisi.' });
    }
    if (!VALID_KATEGORI.includes(kategori)) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Kategori menu tidak valid.' });
    }
    if (Number.isNaN(harga) || harga < 0) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Harga jual tidak boleh negatif.' });
    }
    if (!VALID_STATUS.includes(status_menu)) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Status menu tidak valid.' });
    }

    const [result] = await pool.query(
      'INSERT INTO Menu (nama_menu, kategori, harga_jual, status_menu) VALUES (?, ?, ?, ?)',
      [nama_menu.trim(), kategori, harga, status_menu]
    );
    const idMenu = result.insertId;

    if (req.file) {
      const ext = path.extname(req.file.originalname || '.jpg').toLowerCase() || '.jpg';
      removeMenuPhotos(idMenu);
      fs.renameSync(req.file.path, path.join(MENU_UPLOAD_DIR, `menu_${idMenu}${ext}`));
    }

    const [rows] = await pool.query(
      'SELECT id_menu, nama_menu, kategori, harga_jual, status_menu FROM Menu WHERE id_menu = ?',
      [idMenu]
    );
    res.status(201).json(attachPhoto(rows[0]));
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    console.error('Create menu error:', err);
    res.status(500).json({ message: err.message || 'Gagal menambah menu.' });
  }
});

// PUT /api/menu/:id (ADMIN only)
router.put('/:id', authenticate, authorizeRoles('ADMIN'), upload.single('foto'), async (req, res) => {
  try {
    const idMenu = Number(req.params.id);
    const [existing] = await pool.query('SELECT * FROM Menu WHERE id_menu = ?', [idMenu]);
    if (!existing.length) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).json({ message: 'Menu tidak ditemukan.' });
    }

    const { nama_menu, kategori, harga_jual, status_menu } = req.body;
    const harga = Number(harga_jual);

    if (!nama_menu || !nama_menu.trim()) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Nama menu wajib diisi.' });
    }
    if (!VALID_KATEGORI.includes(kategori)) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Kategori menu tidak valid.' });
    }
    if (Number.isNaN(harga) || harga < 0) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Harga jual tidak boleh negatif.' });
    }
    if (!VALID_STATUS.includes(status_menu)) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Status menu tidak valid.' });
    }

    await pool.query(
      'UPDATE Menu SET nama_menu = ?, kategori = ?, harga_jual = ?, status_menu = ? WHERE id_menu = ?',
      [nama_menu.trim(), kategori, harga, status_menu, idMenu]
    );

    if (req.file) {
      const ext = path.extname(req.file.originalname || '.jpg').toLowerCase() || '.jpg';
      removeMenuPhotos(idMenu);
      fs.renameSync(req.file.path, path.join(MENU_UPLOAD_DIR, `menu_${idMenu}${ext}`));
    }

    const [rows] = await pool.query(
      'SELECT id_menu, nama_menu, kategori, harga_jual, status_menu FROM Menu WHERE id_menu = ?',
      [idMenu]
    );
    res.json(attachPhoto(rows[0]));
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    console.error('Update menu error:', err);
    res.status(500).json({ message: err.message || 'Gagal memperbarui menu.' });
  }
});

// DELETE /api/menu/:id (ADMIN only)
router.delete('/:id', authenticate, authorizeRoles('ADMIN'), async (req, res) => {
  try {
    const idMenu = Number(req.params.id);
    const [used] = await pool.query(
      'SELECT COUNT(*) AS cnt FROM Detail_Pesanan WHERE id_menu = ?',
      [idMenu]
    );
    if (used[0].cnt > 0) {
      return res.status(409).json({
        message: 'Menu sudah pernah dipesan dan tercatat di riwayat transaksi. Ubah status menjadi Nonaktif saja.',
      });
    }

    const [result] = await pool.query('DELETE FROM Menu WHERE id_menu = ?', [idMenu]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Menu tidak ditemukan.' });
    }

    removeMenuPhotos(idMenu);
    res.json({ message: 'Menu berhasil dihapus.' });
  } catch (err) {
    console.error('Delete menu error:', err);
    res.status(500).json({ message: 'Gagal menghapus menu.' });
  }
});

module.exports = router;
