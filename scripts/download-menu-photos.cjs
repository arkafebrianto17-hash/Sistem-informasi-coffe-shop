const fs = require('fs');
const path = require('path');
const pool = require('../backend/src/config/db');

const OUTPUT_DIR = path.join(__dirname, '../frontend/public/images/menu');
const PEXELS_LICENSE_URL = 'https://www.pexels.com/license/';

// One distinct, manually selected Pexels photo for each current database menu ID.
// The images are representative stock photos; they are not photographs of the cafe's own plating.
const PHOTO_BY_MENU_ID = {
  1: [12821515, 'https://www.pexels.com/photo/espresso-and-latte-on-table-12821515/'],
  2: [21815130, 'https://www.pexels.com/photo/coffee-cup-on-table-21815130/'],
  3: [6769487, 'https://www.pexels.com/photo/a-glass-of-iced-coffee-6769487/'],
  4: [31939227, 'https://www.pexels.com/photo/chilled-iced-latte-beverage-on-rustic-surface-31939227/'],
  5: [36893720, 'https://www.pexels.com/photo/v60-pour-over-coffee-brewing-on-kitchen-scale-36893720/'],
  6: [22884709, 'https://www.pexels.com/photo/close-up-of-a-coffee-siphon-22884709/'],
  7: [14537190, 'https://www.pexels.com/photo/close-up-of-bottles-with-cold-brew-coffee-14537190/'],
  8: [34651089, 'https://www.pexels.com/photo/artistic-cappuccino-with-latte-art-in-textured-mug-34651089/'],
  9: [9501606, 'https://www.pexels.com/photo/latte-on-ceramic-cup-9501606/'],
  10: [7593823, 'https://www.pexels.com/photo/close-up-photo-of-an-espresso-drink-with-latte-art-near-coffee-beans-7593823/'],
  11: [23695268, 'https://www.pexels.com/photo/glass-of-coffee-on-a-wooden-table-23695268/'],
  12: [11009209, 'https://www.pexels.com/photo/avocado-milk-shake-in-glass-with-straw-11009209/'],
  13: [4349777, 'https://www.pexels.com/photo/white-ceramic-mug-on-brown-wooden-table-4349777/'],
  14: [27874915, 'https://www.pexels.com/photo/a-cup-of-coffee-on-a-wooden-table-27874915/'],
  15: [30349793, 'https://www.pexels.com/photo/close-up-of-double-espresso-pouring-in-cups-30349793/'],
  16: [28935721, 'https://www.pexels.com/photo/close-up-of-espresso-in-glass-cup-outdoors-28935721/'],
  17: [19490328, 'https://www.pexels.com/photo/iced-coffee-on-table-19490328/'],
  18: [16411715, 'https://www.pexels.com/photo/drink-with-lemon-16411715/'],
  19: [14930479, 'https://www.pexels.com/photo/mango-cocktail-with-a-slice-of-mango-on-the-side-14930479/'],
  20: [37662776, 'https://www.pexels.com/photo/refreshing-mojito-cocktail-with-fresh-mint-and-lime-37662776/'],
  21: [792613, 'https://www.pexels.com/photo/lemon-iced-tea-with-lemon-fruits-792613/'],
  22: [29173450, 'https://www.pexels.com/photo/refreshing-iced-matcha-latte-in-elegant-glass-29173450/'],
  23: [11051719, 'https://www.pexels.com/photo/iced-tea-with-lemon-standing-on-table-in-cafe-11051719/'],
  24: [32002921, 'https://www.pexels.com/photo/refreshing-iced-tea-with-lychee-and-mint-garnish-32002921/'],
  25: [13694988, 'https://www.pexels.com/photo/close-up-shot-of-hot-chocolate-drink-13694988/'],
  26: [1700859, 'https://www.pexels.com/photo/close-up-photo-of-glass-mug-filled-with-chocolate-drink-1700859/'],
  27: [5946743, 'https://www.pexels.com/photo/mug-of-tea-on-table-in-sunlight-5946743/'],
  28: [32972553, 'https://www.pexels.com/photo/creamy-milkshake-with-cookie-and-whipped-cream-32972553/'],
  29: [5335709, 'https://www.pexels.com/photo/taro-milk-tea-in-clear-glass-5335709/'],
  30: [4294726, 'https://www.pexels.com/photo/a-glass-of-coffee-near-the-fresh-coconut-4294726/'],
  31: [23708982, 'https://www.pexels.com/photo/delicious-frappe-with-whipped-cream-23708982/'],
  32: [4109234, 'https://www.pexels.com/photo/close-up-photo-of-french-fries-4109234/'],
  33: [20535804, 'https://www.pexels.com/photo/nuggets-with-sauce-on-a-plate-20535804/'],
  34: [8508108, 'https://www.pexels.com/photo/sausages-on-a-metal-tray-8508108/'],
  35: [37142269, 'https://www.pexels.com/photo/assorted-indonesian-fried-snacks-in-basket-37142269/'],
  36: [35215468, 'https://www.pexels.com/photo/fried-banana-fritters-on-plate-with-dipping-sauce-35215468/'],
  37: [30628693, 'https://www.pexels.com/photo/appetizing-banana-fritters-with-caramel-drizzle-30628693/'],
  38: [33755328, 'https://www.pexels.com/photo/delicious-sweet-potato-fries-on-artistic-table-33755328/'],
  39: [30537815, 'https://www.pexels.com/photo/close-up-of-freshly-baked-bread-rolls-30537815/'],
  40: [8395783, 'https://www.pexels.com/photo/close-up-shot-of-stir-fried-noodles-with-fried-egg-on-top-8395783/'],
  41: [37106132, 'https://www.pexels.com/photo/spicy-indonesian-mi-goreng-with-kerupuk-37106132/'],
  42: [33312313, 'https://www.pexels.com/photo/delicious-bowl-of-instant-ramen-noodles-on-dark-table-33312313/'],
  43: [37173549, 'https://www.pexels.com/id-id/foto/nasi-goreng-indonesia-dengan-sisi-37173549/'],
  44: [32938733, 'https://www.pexels.com/id-id/foto/nasi-goreng-indonesia-dengan-telur-dan-kerupuk-32938733/'],
  45: [37134625, 'https://www.pexels.com/photo/traditional-indonesian-beef-soup-with-fresh-herbs-37134625/'],
};

function slug(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function downloadPhoto(photoId) {
  const url = `https://images.pexels.com/photos/${photoId}/pexels-photo-${photoId}.jpeg?auto=compress&cs=tinysrgb&w=960&h=960&fit=crop`;
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  const contentType = response.headers.get('content-type') || '';
  if (!response.ok || !contentType.startsWith('image/')) {
    throw new Error(`Pexels photo ${photoId} failed (${response.status}, ${contentType}).`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 5000) throw new Error(`Pexels photo ${photoId} is unexpectedly small.`);
  return buffer;
}

async function main() {
  try {
    const [menus] = await pool.query('SELECT id_menu, nama_menu, kategori FROM Menu ORDER BY id_menu');
    if (!menus.length) throw new Error('Menu table is empty.');
    if (menus.length !== Object.keys(PHOTO_BY_MENU_ID).length) {
      throw new Error(`Expected ${Object.keys(PHOTO_BY_MENU_ID).length} menu rows, found ${menus.length}.`);
    }

    const photoIds = Object.values(PHOTO_BY_MENU_ID).map(([photoId]) => photoId);
    if (new Set(photoIds).size !== photoIds.length) throw new Error('Duplicate Pexels photo ID in the map.');

    const prepared = [];
    for (const menu of menus) {
      const photo = PHOTO_BY_MENU_ID[menu.id_menu];
      if (!photo) throw new Error(`No photo is mapped for menu ID ${menu.id_menu}.`);
      const [photoId, sourceUrl] = photo;
      const buffer = await downloadPhoto(photoId);
      prepared.push({ menu, photoId, sourceUrl, buffer });
      console.log(`Downloaded ${menu.id_menu}/${menus.length}: ${menu.nama_menu}`);
    }

    const manifest = [];
    for (const { menu, photoId, sourceUrl, buffer } of prepared) {
      const category = slug(menu.kategori);
      const filename = `${slug(menu.nama_menu)}.jpg`;
      const relativePath = `${category}/${filename}`;
      const destination = path.join(OUTPUT_DIR, category, filename);
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.writeFileSync(destination, buffer);
      manifest.push({
        id_menu: menu.id_menu,
        nama_menu: menu.nama_menu,
        file: relativePath,
        pexels_photo_id: photoId,
        photographer_page: sourceUrl,
        license: PEXELS_LICENSE_URL,
        note: 'Foto stok representatif; bukan foto penyajian produk Bianconero.',
      });
    }

    fs.writeFileSync(path.join(OUTPUT_DIR, '_sources.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`Saved ${prepared.length} distinct menu photos and source manifest.`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
