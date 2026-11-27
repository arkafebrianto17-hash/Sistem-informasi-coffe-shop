-- ============================================================
-- SISTEM INFORMASI BIANCONERO COFFEE CORNER
-- Database Schema sesuai Dokumen ERD & Relational Mapping
-- 6 Entitas Utama: Pengguna, Meja, Menu, Pesanan, Detail_Pesanan, Transaksi
-- ============================================================

CREATE DATABASE IF NOT EXISTS bianconero_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bianconero_db;

-- 1. Tabel Pengguna
CREATE TABLE IF NOT EXISTS Pengguna (
  id_pengguna INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('ADMIN', 'KASIR', 'BARISTA', 'PELANGGAN') NOT NULL,
  status ENUM('Aktif', 'Nonaktif') NOT NULL DEFAULT 'Aktif'
) ENGINE=InnoDB;

-- 2. Tabel Meja
CREATE TABLE IF NOT EXISTS Meja (
  id_meja INT AUTO_INCREMENT PRIMARY KEY,
  nomor_meja VARCHAR(20) NOT NULL UNIQUE,
  qr_code VARCHAR(255) NOT NULL UNIQUE,
  status_meja ENUM('Tersedia', 'Terisi') NOT NULL DEFAULT 'Tersedia'
) ENGINE=InnoDB;

-- 3. Tabel Menu
CREATE TABLE IF NOT EXISTS Menu (
  id_menu INT AUTO_INCREMENT PRIMARY KEY,
  nama_menu VARCHAR(120) NOT NULL,
  kategori ENUM('Bianconero Coffee', 'Black Coffee', 'Non Coffee', 'Bianco Snack') NOT NULL,
  harga_jual DECIMAL(12,2) NOT NULL CHECK (harga_jual >= 0),
  status_menu ENUM('Aktif', 'Nonaktif') NOT NULL DEFAULT 'Aktif'
) ENGINE=InnoDB;

-- 4. Tabel Pesanan
CREATE TABLE IF NOT EXISTS Pesanan (
  id_pesanan INT AUTO_INCREMENT PRIMARY KEY,
  id_pengguna INT NOT NULL,
  id_meja INT NULL,
  tanggal_pesanan DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  tipe_pesanan ENUM('Dine-In', 'Takeaway') NOT NULL,
  status_pesanan ENUM('Menunggu Pembayaran', 'Menunggu', 'Diproses', 'Selesai', 'Dibatalkan') NOT NULL DEFAULT 'Menunggu Pembayaran',
  catatan TEXT NULL,
  CONSTRAINT fk_pesanan_pengguna
    FOREIGN KEY (id_pengguna) REFERENCES Pengguna(id_pengguna)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_pesanan_meja
    FOREIGN KEY (id_meja) REFERENCES Meja(id_meja)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- 5. Tabel Detail_Pesanan
CREATE TABLE IF NOT EXISTS Detail_Pesanan (
  id_detail INT AUTO_INCREMENT PRIMARY KEY,
  id_pesanan INT NOT NULL,
  id_menu INT NOT NULL,
  jumlah INT NOT NULL CHECK (jumlah > 0),
  harga_saat_pesan DECIMAL(12,2) NOT NULL CHECK (harga_saat_pesan >= 0),
  subtotal DECIMAL(12,2) NOT NULL CHECK (subtotal >= 0),
  CONSTRAINT fk_detail_pesanan
    FOREIGN KEY (id_pesanan) REFERENCES Pesanan(id_pesanan)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_detail_menu
    FOREIGN KEY (id_menu) REFERENCES Menu(id_menu)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 6. Tabel Transaksi
CREATE TABLE IF NOT EXISTS Transaksi (
  id_transaksi INT AUTO_INCREMENT PRIMARY KEY,
  id_pesanan INT NOT NULL UNIQUE,
  tanggal_transaksi DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  total DECIMAL(12,2) NOT NULL CHECK (total >= 0),
  metode_pembayaran ENUM('Tunai', 'QRIS') NOT NULL,
  status_pembayaran ENUM('Lunas', 'Pending', 'Gagal') NOT NULL DEFAULT 'Lunas',
  CONSTRAINT fk_transaksi_pesanan
    FOREIGN KEY (id_pesanan) REFERENCES Pesanan(id_pesanan)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;
