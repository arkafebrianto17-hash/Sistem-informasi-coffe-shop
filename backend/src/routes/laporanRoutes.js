const express = require('express');
const pool = require('../config/db');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET /api/laporan/dashboard
router.get('/dashboard', authenticate, async (req, res) => {
  try {
    const days = Math.min(Math.max(Number(req.query.days || 7), 1), 90);

    const [[todayOrders]] = await pool.query(
      `SELECT COUNT(*) AS total_pesanan,
              SUM(CASE WHEN status_pesanan = 'Menunggu Pembayaran' THEN 1 ELSE 0 END) AS menunggu_pembayaran,
              SUM(CASE WHEN status_pesanan = 'Menunggu' THEN 1 ELSE 0 END) AS menunggu,
              SUM(CASE WHEN status_pesanan = 'Diproses' THEN 1 ELSE 0 END) AS diproses,
              SUM(CASE WHEN status_pesanan = 'Selesai' THEN 1 ELSE 0 END) AS selesai
       FROM Pesanan
       WHERE DATE(tanggal_pesanan) = CURDATE()`
    );

    const [[allOrders]] = await pool.query(
      `SELECT COUNT(*) AS total_pesanan,
              SUM(CASE WHEN status_pesanan = 'Menunggu Pembayaran' THEN 1 ELSE 0 END) AS menunggu_pembayaran,
              SUM(CASE WHEN status_pesanan = 'Menunggu' THEN 1 ELSE 0 END) AS menunggu,
              SUM(CASE WHEN status_pesanan = 'Diproses' THEN 1 ELSE 0 END) AS diproses,
              SUM(CASE WHEN status_pesanan = 'Selesai' THEN 1 ELSE 0 END) AS selesai
       FROM Pesanan`
    );

    const [[todaySales]] = await pool.query(
      `SELECT COALESCE(SUM(total), 0) AS total_penjualan, COUNT(*) AS jumlah_transaksi
       FROM Transaksi
       WHERE status_pembayaran = 'Lunas' AND DATE(tanggal_transaksi) = CURDATE()`
    );

    const [[totalSales]] = await pool.query(
      `SELECT COALESCE(SUM(total), 0) AS total_penjualan, COUNT(*) AS jumlah_transaksi
       FROM Transaksi
       WHERE status_pembayaran = 'Lunas'`
    );

    const [[mejaStats]] = await pool.query(
      `SELECT COUNT(*) AS total_meja,
              SUM(CASE WHEN status_meja = 'Terisi' THEN 1 ELSE 0 END) AS meja_terisi
       FROM Meja`
    );

    const [[menuStats]] = await pool.query(
      `SELECT COUNT(*) AS menu_aktif FROM Menu WHERE status_menu = 'Aktif'`
    );

    const [salesSeries] = await pool.query(
      `SELECT DATE_FORMAT(DATE(tanggal_transaksi), '%Y-%m-%d') AS tanggal,
              COALESCE(SUM(total), 0) AS total
       FROM Transaksi
       WHERE status_pembayaran = 'Lunas'
         AND tanggal_transaksi >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       GROUP BY DATE(tanggal_transaksi)
       ORDER BY tanggal ASC`,
      [days - 1]
    );

    const [topMenus] = await pool.query(
      `SELECT m.id_menu, m.nama_menu, m.kategori, m.harga_jual,
              SUM(dp.jumlah) AS total_terjual,
              SUM(dp.subtotal) AS total_pendapatan
       FROM Detail_Pesanan dp
       JOIN Menu m ON m.id_menu = dp.id_menu
       JOIN Pesanan p ON p.id_pesanan = dp.id_pesanan
       WHERE p.status_pesanan != 'Dibatalkan'
       GROUP BY m.id_menu, m.nama_menu, m.kategori, m.harga_jual
       ORDER BY total_terjual DESC
       LIMIT 5`
    );

    const [recentOrders] = await pool.query(
      `SELECT p.id_pesanan, p.tanggal_pesanan, p.tipe_pesanan, p.status_pesanan,
              mj.nomor_meja, u.nama AS nama_pengguna,
              COALESCE((SELECT SUM(dp.subtotal) FROM Detail_Pesanan dp WHERE dp.id_pesanan = p.id_pesanan), 0) AS total
       FROM Pesanan p
       JOIN Pengguna u ON u.id_pengguna = p.id_pengguna
       LEFT JOIN Meja mj ON mj.id_meja = p.id_meja
       ORDER BY p.tanggal_pesanan DESC, p.id_pesanan DESC
       LIMIT 6`
    );

    const [tables] = await pool.query(
      'SELECT id_meja, nomor_meja, qr_code, status_meja FROM Meja ORDER BY nomor_meja ASC'
    );

    res.json({
      stats: {
        pesanan_hari_ini: Number(todayOrders.total_pesanan || 0),
        menunggu_pembayaran_hari_ini: Number(todayOrders.menunggu_pembayaran || 0),
        menunggu_hari_ini: Number(todayOrders.menunggu || 0),
        diproses_hari_ini: Number(todayOrders.diproses || 0),
        selesai_hari_ini: Number(todayOrders.selesai || 0),
        total_pesanan_semua: Number(allOrders.total_pesanan || 0),
        menunggu_pembayaran_semua: Number(allOrders.menunggu_pembayaran || 0),
        menunggu_semua: Number(allOrders.menunggu || 0),
        diproses_semua: Number(allOrders.diproses || 0),
        selesai_semua: Number(allOrders.selesai || 0),
        penjualan_hari_ini: Number(todaySales.total_penjualan || 0),
        transaksi_hari_ini: Number(todaySales.jumlah_transaksi || 0),
        total_penjualan: Number(totalSales.total_penjualan || 0),
        total_transaksi: Number(totalSales.jumlah_transaksi || 0),
        total_meja: Number(mejaStats.total_meja || 0),
        meja_terisi: Number(mejaStats.meja_terisi || 0),
        menu_aktif: Number(menuStats.menu_aktif || 0),
      },
      salesSeries: salesSeries.map((s) => ({ tanggal: s.tanggal, total: Number(s.total) })),
      topMenus: topMenus.map((m) => ({
        ...m,
        harga_jual: Number(m.harga_jual),
        total_terjual: Number(m.total_terjual),
        total_pendapatan: Number(m.total_pendapatan),
      })),
      recentOrders: recentOrders.map((o) => ({
        ...o,
        kode_pesanan: `PS-${String(o.id_pesanan).padStart(4, '0')}`,
        total: Number(o.total),
      })),
      tables,
    });
  } catch (err) {
    console.error('Dashboard report error:', err);
    res.status(500).json({ message: 'Gagal memuat statistik dashboard.' });
  }
});

// GET /api/laporan/penjualan (ADMIN & KASIR)
router.get('/penjualan', authenticate, authorizeRoles('ADMIN', 'KASIR'), async (req, res) => {
  try {
    const { period = 'harian', tanggal = '', start = '', end = '' } = req.query;

    let dateCondition = '';
    const params = [];

    if (start && end) {
      dateCondition = 'AND DATE(t.tanggal_transaksi) BETWEEN ? AND ?';
      params.push(start, end);
    } else if (period === 'harian') {
      const targetDate = tanggal || new Date().toISOString().slice(0, 10);
      dateCondition = 'AND DATE(t.tanggal_transaksi) = ?';
      params.push(targetDate);
    } else if (period === 'mingguan') {
      dateCondition = 'AND t.tanggal_transaksi >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)';
    } else if (period === 'bulanan') {
      dateCondition = 'AND MONTH(t.tanggal_transaksi) = MONTH(CURDATE()) AND YEAR(t.tanggal_transaksi) = YEAR(CURDATE())';
    }

    const [[summary]] = await pool.query(
      `SELECT COALESCE(SUM(t.total), 0) AS total_penjualan,
              COUNT(*) AS total_transaksi,
              COALESCE(AVG(t.total), 0) AS rata_rata
       FROM Transaksi t
       WHERE t.status_pembayaran = 'Lunas' ${dateCondition}`,
      params
    );

    const chartSql =
      period === 'harian' && !start
        ? `SELECT DATE_FORMAT(t.tanggal_transaksi, '%H:00') AS label,
                  COALESCE(SUM(t.total), 0) AS total,
                  COUNT(*) AS jumlah
           FROM Transaksi t
           WHERE t.status_pembayaran = 'Lunas' ${dateCondition}
           GROUP BY HOUR(t.tanggal_transaksi), DATE_FORMAT(t.tanggal_transaksi, '%H:00')
           ORDER BY HOUR(t.tanggal_transaksi) ASC`
        : `SELECT DATE_FORMAT(DATE(t.tanggal_transaksi), '%d %b') AS label,
                  DATE(t.tanggal_transaksi) AS sort_date,
                  COALESCE(SUM(t.total), 0) AS total,
                  COUNT(*) AS jumlah
           FROM Transaksi t
           WHERE t.status_pembayaran = 'Lunas' ${dateCondition}
           GROUP BY DATE(t.tanggal_transaksi), DATE_FORMAT(DATE(t.tanggal_transaksi), '%d %b')
           ORDER BY sort_date ASC`;

    const [chart] = await pool.query(chartSql, params);

    const [transactions] = await pool.query(
      `SELECT t.id_transaksi, t.id_pesanan, t.tanggal_transaksi, t.total,
              t.metode_pembayaran, t.status_pembayaran,
              p.tipe_pesanan, mj.nomor_meja, u.nama AS nama_pengguna
       FROM Transaksi t
       JOIN Pesanan p ON p.id_pesanan = t.id_pesanan
       JOIN Pengguna u ON u.id_pengguna = p.id_pengguna
       LEFT JOIN Meja mj ON mj.id_meja = p.id_meja
       WHERE t.status_pembayaran = 'Lunas' ${dateCondition}
       ORDER BY t.tanggal_transaksi DESC`,
      params
    );

    const [byMethod] = await pool.query(
      `SELECT t.metode_pembayaran, COUNT(*) AS jumlah, COALESCE(SUM(t.total), 0) AS total
       FROM Transaksi t
       WHERE t.status_pembayaran = 'Lunas' ${dateCondition}
       GROUP BY t.metode_pembayaran`,
      params
    );

    const [menuBreakdown] = await pool.query(
      `SELECT m.id_menu, m.nama_menu, m.kategori,
              SUM(dp.jumlah) AS qty_terjual,
              SUM(dp.subtotal) AS total_penjualan
       FROM Detail_Pesanan dp
       JOIN Menu m ON m.id_menu = dp.id_menu
       JOIN Pesanan p ON p.id_pesanan = dp.id_pesanan
       JOIN Transaksi t ON t.id_pesanan = p.id_pesanan
       WHERE t.status_pembayaran = 'Lunas' ${dateCondition}
       GROUP BY m.id_menu, m.nama_menu, m.kategori
       ORDER BY qty_terjual DESC`,
      params
    );

    res.json({
      summary: {
        total_penjualan: Number(summary.total_penjualan || 0),
        total_transaksi: Number(summary.total_transaksi || 0),
        rata_rata: Number(summary.rata_rata || 0),
      },
      chart: chart.map((c) => ({ label: c.label, total: Number(c.total), jumlah: Number(c.jumlah) })),
      byMethod: byMethod.map((m) => ({
        metode_pembayaran: m.metode_pembayaran,
        jumlah: Number(m.jumlah),
        total: Number(m.total),
      })),
      menuBreakdown: menuBreakdown.map((m) => ({
        ...m,
        qty_terjual: Number(m.qty_terjual),
        total_penjualan: Number(m.total_penjualan),
      })),
      transactions: transactions.map((t) => ({
        ...t,
        kode_transaksi: `TRX-${String(t.id_transaksi).padStart(5, '0')}`,
        kode_pesanan: `PS-${String(t.id_pesanan).padStart(4, '0')}`,
        total: Number(t.total),
      })),
    });
  } catch (err) {
    console.error('Sales report error:', err);
    res.status(500).json({ message: 'Gagal memuat laporan penjualan.' });
  }
});

module.exports = router;
