import { restaurantConfigSchema } from '../../src/platform/restaurant-config.ts';

export const juniperCafeRestaurantConfig = restaurantConfigSchema.parse({
  id: 'juniper-cafe',
  name: 'Juniper Café',
  legalName: 'Juniper Café (sample deployment)',
  locale: 'en-IN',
  currency: 'INR',
  timezone: 'Asia/Kolkata',
  contact: {
    phone: '',
    whatsapp: '',
  },
  branding: {
    logo: '/brands/juniper-cafe-mark.svg',
    primaryColor: '#315e4e',
    primaryDarkColor: '#21372f',
    accentColor: '#d5a747',
    backgroundColor: '#fbf8ef',
    foregroundColor: '#21372f',
    tagline: 'Coffee, brunch & slow mornings.',
    displayFont: 'Playfair Display',
    bodyFont: 'Inter',
  },
  locations: [
    { id: 'sample-location', name: 'Juniper Café — Sample', address: 'Replace with this restaurant’s address before publishing.' },
  ],
  storefront: {
    themeId: 'juniper-cafe',
    enabledPages: ['home', 'menu'],
    homeSections: ['hero', 'featured-menu'],
  },
});

export default juniperCafeRestaurantConfig;
