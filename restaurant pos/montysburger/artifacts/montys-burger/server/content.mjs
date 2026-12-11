import { isScheduledActive, BusinessError } from './validation.mjs';
import { getClientMenu } from './client-menu.mjs';

const restaurantClient = process.env.GRUPINV_RESTAURANT_CLIENT || 'montys';
const source = getClientMenu(restaurantClient);
const montysImages = ['/assets/menu/chicken-smash-burger.jpg', '/assets/menu/double-smash-burger.jpg', '/assets/menu/paneer-burger.jpg', '/assets/menu/bang-bang-dip.jpg', '/assets/menu/cheesy-dip.jpg'];
const seed = source.items.map((item, i) => ({
  ...item,
  mediaUrl: restaurantClient === 'montys'
    ? (montysImages[i] || '/assets/menu/crinkle-fries.jpg')
    : restaurantClient === 'juniper-cafe' ? '/assets/menu/juniper-cafe-placeholder.svg' : '/brands/restaurant-placeholder.svg',
  mediaType: 'image',
  archived: false,
}));
export async function getProducts(db, includeArchived = false) {
  const { rows } = await db.query('SELECT id, data, archived FROM montys_products ORDER BY updated_at ASC');
  const items = new Map(seed.map(item => [item.id, item]));
  for (const row of rows) items.set(row.id, { ...row.data, id: row.id, archived: row.archived });
  return [...items.values()].filter(item => includeArchived || !item.archived);
}
export async function getSlides(db, all = false) {
  const { rows } = await db.query('SELECT id, data FROM montys_slides');
  return rows.map(r => ({ ...r.data, id: r.id })).filter(s => all || isScheduledActive(s)).sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
}
export async function getCoupons(db) {
  const { rows } = await db.query('SELECT id, code, data, used FROM montys_coupons ORDER BY updated_at DESC');
  return rows.map(r => ({ ...r.data, id: r.id, code: r.code, used: r.used }));
}
export async function mediaFields(db, mediaId, existing, required = false) {
  if (!mediaId) {
    if (required && !existing?.mediaUrl) throw new BusinessError('Upload media before publishing this entry.');
    return { mediaUrl: existing?.mediaUrl, mediaType: existing?.mediaType || 'image' };
  }
  const { rows } = await db.query('SELECT mime FROM montys_media WHERE id=$1', [mediaId]);
  if (!rows.length) throw new BusinessError('Uploaded media was not found.');
  return { mediaUrl: `/api/media/${mediaId}`, mediaType: rows[0].mime.startsWith('video/') ? 'video' : 'image' };
}
