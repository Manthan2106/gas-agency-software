import { restaurantConfigSchema } from '../../src/platform/restaurant-config.ts';

export const montysRestaurantConfig = restaurantConfigSchema.parse({
  id: 'montys-burger',
  name: "Monty's Burger",
  locale: 'en-IN',
  currency: 'INR',
  timezone: 'Asia/Kolkata',
  contact: {
    phone: '+91 63520 13759',
    whatsapp: '+916352013759',
    instagram: 'https://www.instagram.com/montysindia/',
  },
  branding: {
    logo: '/montys-mark.svg',
    primaryColor: '#5c1a2e',
    primaryDarkColor: '#3d1020',
    accentColor: '#e8a020',
    backgroundColor: '#f5edd4',
    foregroundColor: '#1a0a08',
    tagline: 'Perfectly Smashed. Deeply Satisfying.',
    displayFont: 'Anton',
    bodyFont: 'DM Sans',
  },
  locations: [
    { id: 'vadodara', name: "Monty's Burger — Vadodara", address: 'Vadodara, Gujarat, India', phone: '+91 63520 13759' },
  ],
  storefront: {
    themeId: 'montys-smash',
    enabledPages: ['home', 'menu', 'about', 'offers', 'locations', 'gallery', 'contact', 'faq'],
    homeSections: ['hero', 'featured-menu', 'story', 'gallery', 'locations', 'offers'],
  },
});

export default montysRestaurantConfig;
