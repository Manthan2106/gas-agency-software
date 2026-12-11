import type { MenuItem } from './data';

export type Media = { id: string; url: string; type: 'image' | 'video' };
export type LiveProduct = MenuItem & { mediaUrl?: string; mediaType?: 'image' | 'video'; archived?: boolean };
export type ShowcaseSlide = {
  id: string; kind: 'offer' | 'highlight' | 'bestseller'; title: string; description: string;
  mediaUrl: string; mediaType: 'image' | 'video'; mediaId?: string;
  link: string; active: boolean; sortOrder: number; startsAt: string | null; endsAt: string | null;
};
export type Coupon = {
  id: string; code: string; discountType: 'percent' | 'fixed'; amount: number; minimumSpend: number;
  maxDiscount: number | null; startsAt: string | null; endsAt: string; maxUses: number;
  perCustomerLimit: number; active: boolean; used: number;
};
export type CatalogData = { products: LiveProduct[]; slides: ShowcaseSlide[] };

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  // `/api` is already routed to the workspace's shared API artifact. Use a
  // restaurant-specific prefix so this deployment's Express API receives requests.
  const requestPath = path.replace(/^\/api(?=\/|$)/, '/restaurant-api');
  const response = await fetch(requestPath, {
    credentials: 'same-origin', ...options,
    headers: options.body instanceof FormData ? options.headers : { 'Content-Type': 'application/json', ...options.headers },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'The request could not be completed.');
  return data as T;
}
