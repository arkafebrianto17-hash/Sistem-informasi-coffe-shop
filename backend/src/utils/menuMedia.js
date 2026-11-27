const fs = require('fs');
const os = require('os');
const path = require('path');

const IS_NETLIFY = process.env.NETLIFY === 'true';
const MENU_UPLOAD_DIR = IS_NETLIFY
  ? path.join(os.tmpdir(), 'bianconero-uploads', 'menu')
  : path.join(__dirname, '../../uploads/menu');
const MENU_ASSET_DIR = path.join(__dirname, '../../../frontend/public/images/menu');

function toSlug(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function ensureMenuUploadDir() {
  if (!fs.existsSync(MENU_UPLOAD_DIR)) {
    fs.mkdirSync(MENU_UPLOAD_DIR, { recursive: true });
  }
}

async function getMenuPhotoUrl(idMenu, namaMenu, kategori) {
  ensureMenuUploadDir();
  const files = fs.readdirSync(MENU_UPLOAD_DIR);
  const match = files.find((file) => file.startsWith(`menu_${idMenu}.`));
  if (match) return `/uploads/menu/${match}`;

  const categorySlug = toSlug(kategori);
  const menuSlug = toSlug(namaMenu);
  for (const ext of ['webp', 'jpg', 'jpeg']) {
    const filename = `${menuSlug}.${ext}`;
    if (fs.existsSync(path.join(MENU_ASSET_DIR, categorySlug, filename))) {
      return `/images/menu/${categorySlug}/${filename}`;
    }
  }
  return null;
}

async function saveMenuPhoto(idMenu, ext, buffer) {
  ensureMenuUploadDir();
  await removeMenuPhotos(idMenu);
  const safeExt = String(ext || '.jpg').toLowerCase();
  fs.writeFileSync(path.join(MENU_UPLOAD_DIR, `menu_${idMenu}${safeExt}`), buffer);
}

async function removeMenuPhotos(idMenu) {
  ensureMenuUploadDir();
  const files = fs.readdirSync(MENU_UPLOAD_DIR);
  for (const file of files) {
    if (file.startsWith(`menu_${idMenu}.`)) {
      fs.unlinkSync(path.join(MENU_UPLOAD_DIR, file));
    }
  }
}

module.exports = {
  MENU_UPLOAD_DIR,
  ensureMenuUploadDir,
  getMenuPhotoUrl,
  removeMenuPhotos,
  saveMenuPhoto,
};
