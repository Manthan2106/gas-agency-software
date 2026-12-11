import type { RestaurantConfig } from '../../src/platform/restaurant-config.ts';

export const restaurantTemplateConfig: RestaurantConfig = {
  id: 'restaurant-template',
  name: 'Your Restaurant',
  locale: 'en-IN',
  currency: 'INR',
  timezone: 'Asia/Kolkata',
  contact: {},
  branding: {
    logo: '/brands/restaurant-placeholder.svg',
    primaryColor: '#315e4e',
    primaryDarkColor: '#21372f',
    accentColor: '#d5a747',
    backgroundColor: '#fbf8ef',
    foregroundColor: '#21372f',
    tagline: 'Add your restaurant tagline.',
    displayFont: 'Georgia',
    bodyFont: 'Arial',
  },
  locations: [{ id: 'main-location', name: 'Main location', address: 'Replace with the restaurant address.' }],
  storefront: {
    themeId: 'starter-minimal',
    enabledPages: ['home', 'menu'],
    homeSections: ['hero', 'featured-menu'],
  },
};

export default restaurantTemplateConfig;
