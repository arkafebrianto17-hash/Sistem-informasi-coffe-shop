const express = require('express');
const pool = require('../config/db');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { getMenuPhotoUrl } = require('../utils/menuMedia');

const router = express.Router();
const VALID_TIPE = ['Dine-In', 'Takeaway'];
const VALID_STATUS = ['Menunggu Pembayaran', 'Menunggu', 'Diproses', 'Selesai', 'Dibatalkan'];

async function hydrateOrders(orders) {
  if (!orders.length) return [];
  const ids = orders.map((o) => o.id_pesanan);
  const [details] = await pool.query(
    `SELECT dp.id_detail, dp.id_pesanan, dp.id_menu, m.nama_menu, m.kategori,
            dp.jumlah, dp.harga_saat_pesan, dp.subtotal
     FROM Detail_Pesanan dp
     JOIN Menu m ON m.id_menu = dp.id_menu
     WHERE dp.id_pesanan IN (?)
     ORDER BY dp.id_detail ASC`,
    [ids]
  );

  const byOrder = new Map();
  const hydratedDetails = await Promise.all(details.map(async (d) => ({
    ...d,
    foto_url: await getMenuPhotoUrl(d.id_menu, d.nama_menu, d.kategori),
    harga_saat_pesan: Number(d.harga_saat_pesan),
    subtotal: Number(d.subtotal),
  })));

  for (const d of hydratedDetails) {
    if (!byOrder.has(d.id_pesanan)) byOrder.set(d.id_pesanan, []);
    byOrder.get(d.id_pesanan).push(d);
  }

  return orders.map((o) => {
    const items = byOrder.get(o.id_pesanan) || [];
    const total = items.reduce((sum, i) => sum + Number(i.subtotal), 0);
    return {
      ...o,
      kode_pesanan: `PS-${String(o.id_pesanan).padStart(4, '0')}`,
      total,
      items,
    };
  });
}

// GET /api/pesanan
router.get('/', authenticate, async (req, res) => {
  try {
    const { q = '', status = '', tipe = '', unpaid = '' } = req.query;
    let sql = `
      SELECT p.id_pesanan, p.id_pengguna, u.nama AS nama_pengguna, u.role AS role_pengguna,
             p.id_meja, mj.nomor_meja, p.tanggal_pesanan, p.tipe_pesanan, p.status_pesanan, p.catatan,
             t.id_transaksi, t.total AS total_transaksi, t.metode_pembayaran, t.status_pembayaran
      FROM Pesanan p
      JOIN Pengguna u ON u.id_pengguna = p.id_pengguna
      LEFT JOIN Meja mj ON mj.id_meja = p.id_meja
      LEFT JOIN Transaksi t ON t.id_pesanan = p.id_pesanan
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'PELANGGAN') {
      sql += ' AND p.id_pengguna = ?';
      params.push(req.user.id_pengguna);
    }

    // Barista hanya melihat pesanan yang berstatus aktif dan transaksinya Lunas.
    if (req.user.role === 'BARISTA') {
      sql += ' AND p.status_pesanan IN ("Menunggu", "Diproses", "Selesai") AND t.status_pembayaran = "Lunas"';
    }

    if (q.trim()) {
      const search = `%${q.trim()}%`;
      sql += ' AND (CAST(p.id_pesanan AS CHAR) LIKE ? OR u.nama LIKE ? OR mj.nomor_meja LIKE ? OR p.catatan LIKE ?)';
      params.push(search, search, search, search);
    }
    if (status && VALID_STATUS.includes(status)) {
      sql += ' AND p.status_pesanan = ?';
      params.push(status);
    }
    if (tipe && VALID_TIPE.includes(tipe)) {
      sql += ' AND p.tipe_pesanan = ?';
      params.push(tipe);
    }
    if (unpaid === 'true') {
      sql += ' AND t.id_transaksi IS NULL AND p.status_pesanan NOT IN ("Dibatalkan")';
    }

    sql += ' ORDER BY p.tanggal_pesanan DESC, p.id_pesanan DESC';
    const [rows] = await pool.query(sql, params);
    const hydrated = await hydrateOrders(rows);
    res.json(hydrated);
  } catch (err) {
    console.error('Get pesanan error:', err);
    res.status(500).json({ message: 'Gagal mengambil data pesanan.' });
  }
});

// GET /api/pesanan/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query(
      `SELECT p.id_pesanan, p.id_pengguna, u.nama AS nama_pengguna, u.role AS role_pengguna,
              p.id_meja, mj.nomor_meja, p.tanggal_pesanan, p.tipe_pesanan, p.status_pesanan, p.catatan,
              t.id_transaksi, t.total AS total_transaksi, t.metode_pembayaran, t.status_pembayaran, t.tanggal_transaksi
       FROM Pesanan p
       JOIN Pengguna u ON u.id_pengguna = p.id_pengguna
       LEFT JOIN Meja mj ON mj.id_meja = p.id_meja
       LEFT JOIN Transaksi t ON t.id_pesanan = p.id_pesanan
       WHERE p.id_pesanan = ?`,
      [id]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
    }
    if (req.user.role === 'PELANGGAN' && rows[0].id_pengguna !== req.user.id_pengguna) {
      return res.status(403).json({ message: 'Anda tidak memiliki akses ke pesanan ini.' });
    }
    if (
      req.user.role === 'BARISTA' &&
      (!['Menunggu', 'Diproses', 'Selesai'].includes(rows[0].status_pesanan) ||
        rows[0].status_pembayaran !== 'Lunas')
    ) {
      return res.status(404).json({ message: 'Pesanan lunas tidak ditemukan.' });
    }

    const hydrated = await hydrateOrders(rows);
    res.json(hydrated[0]);
  } catch (err) {
    console.error('Get pesanan detail error:', err);
    res.status(500).json({ message: 'Gagal mengambil detail pesanan.' });
  }
});

// POST /api/pesanan (ADMIN, KASIR, PELANGGAN)
router.post(
  '/',
  authenticate,
  authorizeRoles('ADMIN', 'KASIR', 'PELANGGAN'),
  async (req, res) => {
    const conn = await pool.getConnection();
    try {
      const { tipe_pesanan, id_meja = null, catatan = '', items } = req.body;

      if (!VALID_TIPE.includes(tipe_pesanan)) {
        return res.status(400).json({ message: 'Tipe pesanan harus Dine-In atau Takeaway.' });
      }
      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: 'Pilih minimal satu item menu.' });
      }

      let resolvedMejaId = null;
      if (tipe_pesanan === 'Dine-In') {
        resolvedMejaId = Number(id_meja);
        if (!resolvedMejaId) {
          return res.status(400).json({ message: 'Pesanan Dine-In wajib memilih meja.' });
        }
        const [mejaRows] = await conn.query('SELECT id_meja FROM Meja WHERE id_meja = ?', [
          resolvedMejaId,
        ]);
        if (!mejaRows.length) {
          return res.status(404).json({ message: 'Meja yang dipilih tidak ditemukan.' });
        }
      }

      // Validasi & gabungkan item duplikat
      const mergedItems = new Map();
      for (const item of items) {
        const idMenu = Number(item.id_menu);
        const jumlah = Number(item.jumlah);
        if (!idMenu || !Number.isInteger(jumlah) || jumlah <= 0) {
          return res.status(400).json({ message: 'Jumlah item pesanan harus lebih besar dari 0.' });
        }
        mergedItems.set(idMenu, (mergedItems.get(idMenu) || 0) + jumlah);
      }

      const menuIds = [...mergedItems.keys()];
      const [menuRows] = await conn.query(
        'SELECT id_menu, nama_menu, harga_jual, status_menu FROM Menu WHERE id_menu IN (?)',
        [menuIds]
      );
      const menuMap = new Map(menuRows.map((m) => [m.id_menu, m]));

      for (const idMenu of menuIds) {
        const menu = menuMap.get(idMenu);
        if (!menu) {
          return res.status(404).json({ message: `Menu ID ${idMenu} tidak ditemukan.` });
        }
        if (menu.status_menu !== 'Aktif') {
          return res.status(400).json({
            message: `Menu "${menu.nama_menu}" sedang tidak aktif dan tidak dapat dipesan.`,
          });
        }
      }

      await conn.beginTransaction();

      // Status awal: 'Menunggu Pembayaran' — pelanggan harus bayar dulu sebelum barista proses
      const [orderRes] = await conn.query(
        `INSERT INTO Pesanan (id_pengguna, id_meja, tipe_pesanan, status_pesanan, catatan)
         VALUES (?, ?, ?, 'Menunggu Pembayaran', ?)`,
        [req.user.id_pengguna, resolvedMejaId, tipe_pesanan, catatan ? catatan.trim() : null]
      );
      const idPesanan = orderRes.insertId;

      for (const [idMenu, jumlah] of mergedItems.entries()) {
        const menu = menuMap.get(idMenu);
        const hargaSaatPesan = Number(menu.harga_jual);
        const subtotal = hargaSaatPesan * jumlah;
        await conn.query(
          `INSERT INTO Detail_Pesanan (id_pesanan, id_menu, jumlah, harga_saat_pesan, subtotal)
           VALUES (?, ?, ?, ?, ?)`,
          [idPesanan, idMenu, jumlah, hargaSaatPesan, subtotal]
        );
      }

      // Meja langsung set Terisi karena pelanggan sudah duduk (Dine-In)
      if (resolvedMejaId) {
        await conn.query('UPDATE Meja SET status_meja = "Terisi" WHERE id_meja = ?', [resolvedMejaId]);
      }

      await conn.commit();

      const [created] = await pool.query(
        `SELECT p.id_pesanan, p.id_pengguna, u.nama AS nama_pengguna, u.role AS role_pengguna,
                p.id_meja, mj.nomor_meja, p.tanggal_pesanan, p.tipe_pesanan, p.status_pesanan, p.catatan
         FROM Pesanan p
         JOIN Pengguna u ON u.id_pengguna = p.id_pengguna
         LEFT JOIN Meja mj ON mj.id_meja = p.id_meja
         WHERE p.id_pesanan = ?`,
        [idPesanan]
      );
      const hydrated = await hydrateOrders(created);
      res.status(201).json(hydrated[0]);
    } catch (err) {
      await conn.rollback();
      console.error('Create pesanan error:', err);
      res.status(500).json({ message: 'Gagal membuat pesanan.' });
    } finally {
      conn.release();
    }
  }
);

// PATCH /api/pesanan/:id/status (ADMIN, BARISTA, KASIR)
router.patch(
  '/:id/status',
  authenticate,
  authorizeRoles('ADMIN', 'BARISTA', 'KASIR'),
  async (req, res) => {
    const conn = await pool.getConnection();
    try {
      const idPesanan = Number(req.params.id);
      const { status_pesanan, alasan = '' } = req.body;

      if (!VALID_STATUS.includes(status_pesanan)) {
        return res.status(400).json({ message: 'Status pesanan tidak valid.' });
      }

      const [rows] = await conn.query('SELECT * FROM Pesanan WHERE id_pesanan = ?', [idPesanan]);
      if (!rows.length) {
        return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
      }
      const order = rows[0];

      // Pembatasan role Barista: hanya boleh Diproses dan Selesai
      if (req.user.role === 'BARISTA' && !['Diproses', 'Selesai'].includes(status_pesanan)) {
        return res.status(403).json({
          message: 'Barista hanya dapat memperbarui status pesanan menjadi Diproses atau Selesai.',
        });
      }

      // Status pesanan saja tidak cukup; transaksi harus benar-benar tercatat Lunas.
      if (req.user.role === 'BARISTA') {
        if (!['Menunggu', 'Diproses', 'Selesai'].includes(order.status_pesanan)) {
          return res.status(400).json({
            message: 'Pesanan belum siap diproses atau sudah dibatalkan.',
          });
        }
        const [transactions] = await conn.query(
          'SELECT id_transaksi FROM Transaksi WHERE id_pesanan = ? AND status_pembayaran = \'Lunas\'',
          [idPesanan]
        );
        if (!transactions.length) {
          return res.status(400).json({
            message: 'Pesanan belum lunas. Tunggu kasir mengonfirmasi pembayaran terlebih dahulu.',
          });
        }
      }

      // Business Rule 7: Pesanan yang sudah selesai dibuat tidak dapat dibatalkan
      if (status_pesanan === 'Dibatalkan') {
        if (order.status_pesanan === 'Selesai') {
          return res.status(400).json({
            message: 'Pesanan yang sudah selesai dibuat tidak dapat dibatalkan.',
          });
        }
        if (!alasan || !alasan.trim()) {
          return res.status(400).json({
            message: 'Pembatalan pesanan wajib menyertakan alasan.',
          });
        }
      }

      await conn.beginTransaction();

      let updatedCatatan = order.catatan || '';
      if (status_pesanan === 'Dibatalkan') {
        const noteLine = `[Dibatalkan oleh ${req.user.nama} (${req.user.role}): ${alasan.trim()}]`;
        updatedCatatan = updatedCatatan ? `${updatedCatatan}\n${noteLine}` : noteLine;
      }

      await conn.query(
        'UPDATE Pesanan SET status_pesanan = ?, catatan = ? WHERE id_pesanan = ?',
        [status_pesanan, updatedCatatan || null, idPesanan]
      );

      // Bebaskan meja jika sudah Selesai atau Dibatalkan dan tidak ada pesanan aktif lain di meja tsb
      if (order.id_meja && ['Selesai', 'Dibatalkan'].includes(status_pesanan)) {
        const [otherActive] = await conn.query(
          `SELECT COUNT(*) AS cnt FROM Pesanan
           WHERE id_meja = ? AND id_pesanan != ? AND status_pesanan IN ('Menunggu Pembayaran', 'Menunggu', 'Diproses')`,
          [order.id_meja, idPesanan]
        );
        if (otherActive[0].cnt === 0) {
          await conn.query('UPDATE Meja SET status_meja = "Tersedia" WHERE id_meja = ?', [
            order.id_meja,
          ]);
        }
      }

      await conn.commit();
      res.json({ id_pesanan: idPesanan, status_pesanan, catatan: updatedCatatan || null });
    } catch (err) {
      await conn.rollback();
      console.error('Update pesanan status error:', err);
      res.status(500).json({ message: 'Gagal memperbarui status pesanan.' });
    } finally {
      conn.release();
    }
  }
);

module.exports = router;
