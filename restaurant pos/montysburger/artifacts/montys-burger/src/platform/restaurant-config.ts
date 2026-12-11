import { z } from 'zod';

const colorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a six-digit hex color.');

export const restaurantConfigSchema = z.object({
  id: z.string().min(2).max(64).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(120),
  legalName: z.string().trim().max(160).optional(),
  locale: z.string().min(2).max(24),
  currency: z.string().length(3).regex(/^[A-Z]{3}$/),
  timezone: z.string().min(2).max(80),
  contact: z.object({
    phone: z.string().max(32).optional(),
    whatsapp: z.string().max(32).optional(),
    email: z.string().email().max(254).optional(),
    instagram: z.string().url().max(300).optional(),
  }).strict(),
  branding: z.object({
    logo: z.string().min(1).max(300),
    primaryColor: colorSchema,
    primaryDarkColor: colorSchema,
    accentColor: colorSchema,
    backgroundColor: colorSchema,
    foregroundColor: colorSchema,
    tagline: z.string().trim().min(2).max(120).optional(),
    displayFont: z.string().min(1).max(80),
    bodyFont: z.string().min(1).max(80),
  }).strict(),
  locations: z.array(z.object({
    id: z.string().min(1).max(64),
    name: z.string().min(1).max(120),
    address: z.string().max(300),
    phone: z.string().max(32).optional(),
  }).strict()).min(1).max(30),
  storefront: z.object({
    themeId: z.string().min(1).max(64),
    enabledPages: z.array(z.string().min(1).max(64)).max(50),
    homeSections: z.array(z.string().min(1).max(64)).max(50),
  }).strict(),
}).strict();

export type RestaurantConfig = z.infer<typeof restaurantConfigSchema>;
