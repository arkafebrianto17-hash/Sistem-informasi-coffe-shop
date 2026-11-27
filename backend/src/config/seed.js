const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const MENU_ITEMS = [
  // Bianconero Coffee
  ['Kopi Bianconero', 'Bianconero Coffee', 20000, 'Aktif'],
  ['Kopi Jessika', 'Bianconero Coffee', 20000, 'Aktif'],
  ['Es Kopi Bianco', 'Bianconero Coffee', 20000, 'Aktif'],
  ['Es Kopi Susu Gula Semut', 'Bianconero Coffee', 23000, 'Aktif'],
  ['V60', 'Bianconero Coffee', 25000, 'Aktif'],
  ['Syphone Brew', 'Bianconero Coffee', 25000, 'Aktif'],
  ['Kopi Susu Gula Semut (Bottle)', 'Bianconero Coffee', 25000, 'Aktif'],
  ['Cappucino Hot/Ice', 'Bianconero Coffee', 23000, 'Aktif'],
  ['Coffee Lattee Hot/Ice', 'Bianconero Coffee', 23000, 'Aktif'],
  ['Cappucino/Latte Hot/Ice (Vanila, Caramel, Hazelnut)', 'Bianconero Coffee', 25000, 'Aktif'],
  ['Coffee Mocha Hot/Ice', 'Bianconero Coffee', 25000, 'Aktif'],
  ['Avocado Coffee/Milk', 'Bianconero Coffee', 20000, 'Aktif'],

  // Black Coffee
  ['Kopi Hitam', 'Black Coffee', 15000, 'Aktif'],
  ['Americano', 'Black Coffee', 18000, 'Aktif'],
  ['Espreso', 'Black Coffee', 10000, 'Aktif'],
  ['Double Espreso', 'Black Coffee', 15000, 'Aktif'],
  ['Sweet Ice Americano', 'Black Coffee', 23000, 'Aktif'],

  // Non Coffee
  ['Lemon Squash', 'Non Coffee', 20000, 'Aktif'],
  ['Manggo Squash', 'Non Coffee', 18000, 'Aktif'],
  ['Yuki Mojito', 'Non Coffee', 18000, 'Aktif'],
  ['Ice Tea Bianco', 'Non Coffee', 15000, 'Aktif'],
  ['Matcha', 'Non Coffee', 20000, 'Aktif'],
  ['Lemon Tea', 'Non Coffee', 20000, 'Aktif'],
  ['Lychee Tea', 'Non Coffee', 18000, 'Aktif'],
  ['Chocolatte Hot/Ice', 'Non Coffee', 17000, 'Aktif'],
  ['Milo', 'Non Coffee', 10000, 'Aktif'],
  ['Hot Tea', 'Non Coffee', 10000, 'Aktif'],
  ['Coockies & Cream', 'Non Coffee', 25000, 'Aktif'],
  ['Taro Latte', 'Non Coffee', 23000, 'Aktif'],
  ['Coconut Latte', 'Non Coffee', 23000, 'Aktif'],
  ['Chips Frappe', 'Non Coffee', 25000, 'Aktif'],

  // Bianco Snack
  ['Kentang', 'Bianco Snack', 20000, 'Aktif'],
  ['Nugget', 'Bianco Snack', 20000, 'Aktif'],
  ['Sosis', 'Bianco Snack', 20000, 'Aktif'],
  ['Bianco Mix', 'Bianco Snack', 25000, 'Aktif'],
  ['Pisang Goreng Sambal', 'Bianco Snack', 15000, 'Aktif'],
  ['Pisang Goreng Coklat Keju', 'Bianco Snack', 18000, 'Aktif'],
  ['Ubi Goreng', 'Bianco Snack', 15000, 'Aktif'],
  ['Roti Kompiang', 'Bianco Snack', 15000, 'Aktif'],
  ['Internet (Indomie Telur Kornet)', 'Bianco Snack', 15000, 'Aktif'],
  ['Inter (Indomie Telur)', 'Bianco Snack', 12000, 'Aktif'],
  ['Tante Mio (Tanpa Telur Indomie Doank)', 'Bianco Snack', 10000, 'Aktif'],
  ['Nasi Goreng', 'Bianco Snack', 15000, 'Aktif'],
  ['Nasi Telur Sambal Teri', 'Bianco Snack', 15000, 'Aktif'],
  ['Nasi Gandul', 'Bianco Snack', 15000, 'Aktif'],
];

async function initDatabase({ closeAfter = true } = {}) {
  const isProduction = process.env.NODE_ENV === 'production' || process.env.NETLIFY === 'true';
  const seedDemoData = !isProduction || process.env.SEED_DEMO_DATA === 'true';
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2' } : undefined,
    multipleStatements: true,
  });

  try {
    const schemaPath = path.join(__dirname, '../../../database/schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await conn.query(schemaSql);
    await conn.query(`USE \`${process.env.DB_NAME || 'bianconero_db'}\``);

    // Migrate databases created before "Menunggu Pembayaran" was added to the status enum.
    await conn.query(
      `ALTER TABLE Pesanan
       MODIFY COLUMN status_pesanan
       ENUM('Menunggu Pembayaran', 'Menunggu', 'Diproses', 'Selesai', 'Dibatalkan')
       NOT NULL DEFAULT 'Menunggu Pembayaran'`
    );
    await conn.query(
      `UPDATE Pesanan p
       LEFT JOIN Transaksi t ON t.id_pesanan = p.id_pesanan
       SET p.status_pesanan = CASE
         WHEN t.status_pembayaran = 'Lunas' THEN 'Menunggu'
         ELSE 'Menunggu Pembayaran'
       END
       WHERE p.status_pesanan = ''`
    );

    // Seed Pengguna
    const [[userCount]] = await conn.query('SELECT COUNT(*) AS cnt FROM Pengguna');
    if (userCount.cnt === 0) {
      if (seedDemoData) {
        const users = [
          ['Mando Juventino (Admin)', 'admin', await bcrypt.hash('admin123', 10), 'ADMIN', 'Aktif'],
          ['Kasir BIANCONERO', 'kasir', await bcrypt.hash('kasir123', 10), 'KASIR', 'Aktif'],
          ['Barista BIANCONERO', 'barista', await bcrypt.hash('barista123', 10), 'BARISTA', 'Aktif'],
          ['Pelanggan BIANCONERO', 'pelanggan', await bcrypt.hash('pelanggan123', 10), 'PELANGGAN', 'Aktif'],
        ];
        await conn.query(
          'INSERT INTO Pengguna (nama, username, password_hash, role, status) VALUES ?',
          [users]
        );
      } else {
        const adminUsername = process.env.INITIAL_ADMIN_USERNAME?.trim();
        const adminPassword = process.env.INITIAL_ADMIN_PASSWORD;
        if (!adminUsername || !adminPassword || adminPassword.length < 12) {
          throw new Error(
            'Set INITIAL_ADMIN_USERNAME and INITIAL_ADMIN_PASSWORD (at least 12 characters) to initialize the production admin.'
          );
        }
        const adminName = process.env.INITIAL_ADMIN_NAME?.trim() || 'Admin BIANCONERO';
        await conn.query(
          'INSERT INTO Pengguna (nama, username, password_hash, role, status) VALUES (?, ?, ?, ?, ?)',
          [adminName, adminUsername, await bcrypt.hash(adminPassword, 12), 'ADMIN', 'Aktif']
        );
      }
    }

    // Seed Meja
    const [[mejaCount]] = await conn.query('SELECT COUNT(*) AS cnt FROM Meja');
    if (mejaCount.cnt === 0) {
      const tables = [];
      for (let i = 1; i <= 8; i++) {
        const num = String(i).padStart(2, '0');
        tables.push([`Meja ${num}`, `BIANCONERO-MEJA-${num}`, 'Tersedia']);
      }
      await conn.query('INSERT INTO Meja (nomor_meja, qr_code, status_meja) VALUES ?', [tables]);
    }

    // Seed Menu
    const [[menuCount]] = await conn.query('SELECT COUNT(*) AS cnt FROM Menu');
    if (menuCount.cnt === 0) {
      await conn.query(
        'INSERT INTO Menu (nama_menu, kategori, harga_jual, status_menu) VALUES ?',
        [MENU_ITEMS]
      );
    }

    // Seed initial operational orders & transactions only if empty
    const [[orderCount]] = await conn.query('SELECT COUNT(*) AS cnt FROM Pesanan');
    if (orderCount.cnt === 0 && seedDemoData) {
      const [penggunaRows] = await conn.query('SELECT id_pengguna, username FROM Pengguna');
      const [mejaRows] = await conn.query('SELECT id_meja, nomor_meja FROM Meja ORDER BY id_meja');
      const [menuRows] = await conn.query('SELECT id_menu, nama_menu, harga_jual FROM Menu');

      const kasir = penggunaRows.find((u) => u.username === 'kasir') || penggunaRows[0];
      const pelanggan = penggunaRows.find((u) => u.username === 'pelanggan') || penggunaRows[0];
      const findMenu = (name) => menuRows.find((m) => m.nama_menu === name) || menuRows[0];

      const now = new Date();
      const daysAgo = (d, hours = 10, mins = 30) => {
        const dt = new Date(now);
        dt.setDate(dt.getDate() - d);
        dt.setHours(hours, mins, 0, 0);
        return dt;
      };

      const seedOrders = [
        {
          id_pengguna: kasir.id_pengguna,
          id_meja: mejaRows[0]?.id_meja || null,
          tanggal_pesanan: daysAgo(0, 9, 15),
          tipe_pesanan: 'Dine-In',
          status_pesanan: 'Selesai',
          catatan: 'Gula normal',
          items: [
            { menu: findMenu('Kopi Bianconero'), jumlah: 2 },
            { menu: findMenu('Kentang'), jumlah: 1 },
          ],
          bayar: { metode: 'Tunai', status: 'Lunas' },
        },
        {
          id_pengguna: kasir.id_pengguna,
          id_meja: null,
          tanggal_pesanan: daysAgo(0, 10, 5),
          tipe_pesanan: 'Takeaway',
          status_pesanan: 'Diproses',
          catatan: 'Es dipisah',
          items: [
            { menu: findMenu('Es Kopi Bianco'), jumlah: 1 },
            { menu: findMenu('Americano'), jumlah: 1 },
          ],
          bayar: { metode: 'QRIS', status: 'Lunas' },
        },
        {
          id_pengguna: pelanggan.id_pengguna,
          id_meja: mejaRows[2]?.id_meja || null,
          tanggal_pesanan: daysAgo(0, 10, 25),
          tipe_pesanan: 'Dine-In',
          status_pesanan: 'Menunggu',
          catatan: 'Less ice',
          items: [
            { menu: findMenu('Lemon Squash'), jumlah: 1 },
            { menu: findMenu('Nugget'), jumlah: 1 },
          ],
          bayar: null, // Belum dibayar -> muncul di halaman Pembayaran
        },
        {
          id_pengguna: kasir.id_pengguna,
          id_meja: mejaRows[1]?.id_meja || null,
          tanggal_pesanan: daysAgo(1, 15, 40),
          tipe_pesanan: 'Dine-In',
          status_pesanan: 'Selesai',
          catatan: null,
          items: [
            { menu: findMenu('Americano'), jumlah: 2 },
            { menu: findMenu('Bianco Mix'), jumlah: 1 },
          ],
          bayar: { metode: 'QRIS', status: 'Lunas' },
        },
        {
          id_pengguna: kasir.id_pengguna,
          id_meja: null,
          tanggal_pesanan: daysAgo(2, 18, 20),
          tipe_pesanan: 'Takeaway',
          status_pesanan: 'Selesai',
          catatan: null,
          items: [
            { menu: findMenu('Es Kopi Susu Gula Semut'), jumlah: 3 },
            { menu: findMenu('Pisang Goreng Coklat Keju'), jumlah: 1 },
          ],
          bayar: { metode: 'Tunai', status: 'Lunas' },
        },
        {
          id_pengguna: kasir.id_pengguna,
          id_meja: mejaRows[3]?.id_meja || null,
          tanggal_pesanan: daysAgo(3, 19, 10),
          tipe_pesanan: 'Dine-In',
          status_pesanan: 'Selesai',
          catatan: null,
          items: [
            { menu: findMenu('Cappucino Hot/Ice'), jumlah: 2 },
            { menu: findMenu('Matcha'), jumlah: 1 },
          ],
          bayar: { metode: 'QRIS', status: 'Lunas' },
        },
      ];

      for (const o of seedOrders) {
        const [pRes] = await conn.query(
          `INSERT INTO Pesanan (id_pengguna, id_meja, tanggal_pesanan, tipe_pesanan, status_pesanan, catatan)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [o.id_pengguna, o.id_meja, o.tanggal_pesanan, o.tipe_pesanan, o.status_pesanan, o.catatan]
        );
        const idPesanan = pRes.insertId;
        let total = 0;

        for (const item of o.items) {
          const harga = Number(item.menu.harga_jual);
          const subtotal = harga * item.jumlah;
          total += subtotal;
          await conn.query(
            `INSERT INTO Detail_Pesanan (id_pesanan, id_menu, jumlah, harga_saat_pesan, subtotal)
             VALUES (?, ?, ?, ?, ?)`,
            [idPesanan, item.menu.id_menu, item.jumlah, harga, subtotal]
          );
        }

        if (o.bayar) {
          await conn.query(
            `INSERT INTO Transaksi (id_pesanan, tanggal_transaksi, total, metode_pembayaran, status_pembayaran)
             VALUES (?, ?, ?, ?, ?)`,
            [idPesanan, o.tanggal_pesanan, total, o.bayar.metode, o.bayar.status]
          );
        }

        if (o.id_meja && ['Menunggu', 'Diproses'].includes(o.status_pesanan)) {
          await conn.query('UPDATE Meja SET status_meja = "Terisi" WHERE id_meja = ?', [o.id_meja]);
        }
      }
    }

    console.log('Database bianconero_db berhasil diinisialisasi & diseed.');
  } finally {
    if (closeAfter) {
      await conn.end();
    }
  }
}

if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}

module.exports = { initDatabase };
