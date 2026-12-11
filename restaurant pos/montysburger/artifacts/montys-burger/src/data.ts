import source from '../menu.json';

export type MenuItem = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  price: number;
  currency: string;
  imageAssetId: string | null;
  tags: string[];
  dietary: string[];
  spiceLevel: number | null;
  ingredients: string[];
  allergenInformation: string | null;
  available: boolean | null;
  featured: boolean;
  bestSeller: boolean | null;
  orderUrl: string | null;
  verificationStatus: string;
  notes: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
};

export const menu = source;
export const menuItems = source.items as MenuItem[];
export const categories = source.categories;
export const featured = menuItems.filter(item => item.featured);
let currentMenu = menuItems;
export function updateLiveMenu(items: MenuItem[]) { currentMenu = items; }
export function getMenuItem(id: string) { return currentMenu.find(item => item.id === id); }
export function getLiveMenu() { return currentMenu; }
export const demoLabel = "DEMO DATA — Illustrative data. Not actual Monty's performance.";
export const phone = '916352013759';
export const instagram = 'https://www.instagram.com/montysindia/';

const images: Record<string, string> = {
  MENU_ITEM_001: '/assets/menu/chicken-smash-burger.jpg',
  MENU_ITEM_002: '/assets/menu/double-smash-burger.jpg',
  MENU_ITEM_003: '/assets/menu/paneer-burger.jpg',
  MENU_ITEM_004: '/assets/menu/bang-bang-dip.jpg',
  MENU_ITEM_005: '/assets/menu/cheesy-dip.jpg',
  MENU_ITEM_006: '/assets/menu/crinkle-fries.jpg',
  MENU_ITEM_007: '/assets/menu/crinkle-fries.jpg',
  MENU_ITEM_008: '/assets/menu/crinkle-fries.jpg',
  MENU_ITEM_009: '/assets/menu/crinkle-fries.jpg',
};

export function imageFor(item: MenuItem): string {
  return item.mediaUrl || images[item.id] || '/assets/menu/chicken-smash-burger.jpg';
}

export function price(amount: number): string {
  return `₹${amount}`;
}

export function dietaryLabel(item: MenuItem): string | null {
  if (item.id === 'MENU_ITEM_005' || item.id === 'MENU_ITEM_004') return null;
  if (item.dietary.includes('veg')) return 'VEG';
  if (item.dietary.includes('non-veg')) return 'NON-VEG';
  return null;
}