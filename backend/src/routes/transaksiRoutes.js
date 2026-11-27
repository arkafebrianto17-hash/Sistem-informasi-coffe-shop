const express = require('express');
const pool = require('../config/db');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();
const VALID_METODE = ['Tunai', 'QRIS'];

// GET /api/transaksi (ADMIN & KASIR)
router.get('/', authenticate, authorizeRoles('ADMIN', 'KASIR'), async (req, res) => {
  try {
    const { q = '', metode = '', tanggal = '' } = req.query;
    let sql = `
      SELECT t.id_transaksi, t.id_pesanan, t.tanggal_transaksi, t.total,
             t.metode_pembayaran, t.status_pembayaran,
             p.tipe_pesanan, p.status_pesanan, p.id_meja, mj.nomor_meja,
             u.nama AS nama_pengguna
      FROM Transaksi t
      JOIN Pesanan p ON p.id_pesanan = t.id_pesanan
      JOIN Pengguna u ON u.id_pengguna = p.id_pengguna
      LEFT JOIN Meja mj ON mj.id_meja = p.id_meja
      WHERE 1=1
    `;
    const params = [];

    if (q.trim()) {
      const search = `%${q.trim()}%`;
      sql += ' AND (CAST(t.id_transaksi AS CHAR) LIKE ? OR CAST(t.id_pesanan AS CHAR) LIKE ? OR u.nama LIKE ? OR mj.nomor_meja LIKE ?)';
      params.push(search, search, search, search);
    }
    if (metode && VALID_METODE.includes(metode)) {
      sql += ' AND t.metode_pembayaran = ?';
      params.push(metode);
    }
    if (tanggal) {
      sql += ' AND DATE(t.tanggal_transaksi) = ?';
      params.push(tanggal);
    }

    sql += ' ORDER BY t.tanggal_transaksi DESC, t.id_transaksi DESC';
    const [rows] = await pool.query(sql, params);
    res.json(
      rows.map((r) => ({
        ...r,
        kode_transaksi: `TRX-${String(r.id_transaksi).padStart(5, '0')}`,
        kode_pesanan: `PS-${String(r.id_pesanan).padStart(4, '0')}`,
        total: Number(r.total),
      }))
    );
  } catch (err) {
    console.error('Get transaksi error:', err);
    res.status(500).json({ message: 'Gagal mengambil data transaksi.' });
  }
});

// POST /api/transaksi (ADMIN & KASIR)
router.post('/', authenticate, authorizeRoles('ADMIN', 'KASIR'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { id_pesanan, metode_pembayaran, uang_diterima } = req.body;
    const orderId = Number(id_pesanan);

    if (!orderId) {
      return res.status(400).json({ message: 'ID pesanan wajib dipilih.' });
    }
    if (!VALID_METODE.includes(metode_pembayaran)) {
      return res.status(400).json({ message: 'Metode pembayaran harus Tunai atau QRIS.' });
    }

    const [orders] = await conn.query(
      `SELECT p.*, mj.nomor_meja, u.nama AS nama_pengguna
       FROM Pesanan p
       LEFT JOIN Meja mj ON mj.id_meja = p.id_meja
       JOIN Pengguna u ON u.id_pengguna = p.id_pengguna
       WHERE p.id_pesanan = ?`,
      [orderId]
    );
    if (!orders.length) {
      return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
    }
    const order = orders[0];

    if (order.status_pesanan === 'Dibatalkan') {
      return res.status(400).json({ message: 'Pesanan yang dibatalkan tidak dapat dibayar.' });
    }

    const [existingTrx] = await conn.query(
      'SELECT id_transaksi FROM Transaksi WHERE id_pesanan = ?',
      [orderId]
    );
    if (existingTrx.length) {
      return res.status(409).json({ message: 'Pesanan ini sudah memiliki transaksi pembayaran.' });
    }

    const [detailRows] = await conn.query(
      `SELECT dp.id_detail, dp.id_menu, m.nama_menu, dp.jumlah, dp.harga_saat_pesan, dp.subtotal
       FROM Detail_Pesanan dp
       JOIN Menu m ON m.id_menu = dp.id_menu
       WHERE dp.id_pesanan = ?`,
      [orderId]
    );
    if (!detailRows.length) {
      return res.status(400).json({ message: 'Detail pesanan kosong.' });
    }

    const total = detailRows.reduce((sum, item) => sum + Number(item.subtotal), 0);
    let nominalDiterima = total;
    let kembalian = 0;

    if (metode_pembayaran === 'Tunai') {
      nominalDiterima = Number(uang_diterima);
      if (Number.isNaN(nominalDiterima) || nominalDiterima < total) {
        return res.status(400).json({
          message: `Uang tunai diterima tidak mencukupi total pembayaran (Rp ${total.toLocaleString('id-ID')}).`,
        });
      }
      kembalian = nominalDiterima - total;
    }

    await conn.beginTransaction();

    const [trxRes] = await conn.query(
      `INSERT INTO Transaksi (id_pesanan, total, metode_pembayaran, status_pembayaran)
       VALUES (?, ?, ?, 'Lunas')`,
      [orderId, total, metode_pembayaran]
    );

    // === FLOW BARU: Setelah pembayaran, ubah status pesanan dari 'Menunggu Pembayaran' ke 'Menunggu' ===
    // Ini membuat pesanan terlihat oleh Barista
    if (order.status_pesanan === 'Menunggu Pembayaran') {
      await conn.query(
        'UPDATE Pesanan SET status_pesanan = "Menunggu" WHERE id_pesanan = ?',
        [orderId]
      );
    }

    const [saved] = await conn.query('SELECT * FROM Transaksi WHERE id_transaksi = ?', [
      trxRes.insertId,
    ]);

    await conn.commit();

    res.status(201).json({
      ...saved[0],
      kode_transaksi: `TRX-${String(saved[0].id_transaksi).padStart(5, '0')}`,
      kode_pesanan: `PS-${String(orderId).padStart(4, '0')}`,
      total: Number(saved[0].total),
      uang_diterima: nominalDiterima,
      kembalian,
      tipe_pesanan: order.tipe_pesanan,
      nomor_meja: order.nomor_meja,
      kasir: req.user.nama,
      items: detailRows.map((d) => ({
        ...d,
        harga_saat_pesan: Number(d.harga_saat_pesan),
        subtotal: Number(d.subtotal),
      })),
    });
  } catch (err) {
    await conn.rollback();
    console.error('Create transaksi error:', err);
    res.status(500).json({ message: 'Gagal memproses pembayaran.' });
  } finally {
    conn.release();
  }
});

module.exports = router;
