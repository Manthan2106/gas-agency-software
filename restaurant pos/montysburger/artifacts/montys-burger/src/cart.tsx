import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { getMenuItem, type MenuItem } from './data';
import { useCatalog } from './catalog';
import { useAnalytics } from './analytics';
import { useOperations } from './operations';
import { api } from './catalog-types';
import { calculateInvoiceTax, type InvoiceTaxLine } from './invoices';

export type CartEntry = { menuItemId: string; quantity: number };
export type CartLine = CartEntry & { item: MenuItem; available: boolean; subtotal: number };

const storageKey = 'montys-website-cart-v1';
const couponStorageKey = 'montys-website-cart-coupon-v1';
const itemById = { get: getMenuItem, has: (id: string) => Boolean(getMenuItem(id)) };
const maximumQuantity = 20;

type CouponQuote = { code: string; subtotal: number; discount: number; total: number };
type CouponCheck =
  | { status: 'idle' | 'checking'; quote?: undefined; fingerprint?: undefined; error?: undefined }
  | { status: 'applied'; quote: CouponQuote; fingerprint: string; error?: undefined }
  | { status: 'error'; quote?: undefined; fingerprint?: undefined; error: string };

export function normalizeCart(value: unknown): CartEntry[] {
  if (!Array.isArray(value)) return [];
  const quantities = new Map<string, number>();
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const row = raw as Partial<CartEntry>;
    if (typeof row.menuItemId !== 'string' || !itemById.has(row.menuItemId)) continue;
    if (!Number.isSafeInteger(row.quantity) || (row.quantity ?? 0) < 1) continue;
    quantities.set(row.menuItemId, Math.min(maximumQuantity, (quantities.get(row.menuItemId) ?? 0) + row.quantity!));
  }
  return [...quantities].map(([menuItemId, quantity]) => ({ menuItemId, quantity }));
}

function readCart(): CartEntry[] {
  try { return normalizeCart(JSON.parse(localStorage.getItem(storageKey) || '[]')); } catch { return []; }
}

function readCoupon(): string {
  try { return (localStorage.getItem(couponStorageKey) || '').trim().toUpperCase().slice(0, 32); } catch { return ''; }
}

type CartApi = {
  items: CartEntry[];
  lines: CartLine[];
  confirmation: string;
  couponCode: string;
  couponStatus: CouponCheck['status'];
  couponError: string;
  couponDiscount: number;
  taxLines: InvoiceTaxLine[];
  taxTotal: number;
  getSubtotal: () => number;
  getTotal: () => number;
  getItemCount: () => number;
  applyCouponCode: (code: string) => void;
  removeCouponCode: () => void;
  addItem: (menuItemId: string, quantity?: number) => boolean;
  removeItem: (menuItemId: string) => void;
  incrementQuantity: (menuItemId: string) => void;
  decrementQuantity: (menuItemId: string) => void;
  clearCart: () => void;
  dismissConfirmation: () => void;
};

const CartContext = createContext<CartApi | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { products, loaded } = useCatalog();
  const restoredRef = useRef(false);
  const { isAvailable, state: operationsState } = useOperations();
  const { track } = useAnalytics();
  const [items, setItems] = useState(readCart);
  const itemsRef = useRef(items);
  const resetAtRef = useRef(operationsState.resetAt);
  const [confirmation, setConfirmation] = useState('');
  const confirmationTimer = useRef<number | undefined>(undefined);
  const [couponCode, setCouponCode] = useState(readCoupon);
  const [couponRetry, setCouponRetry] = useState(0);
  const [couponCheck, setCouponCheck] = useState<CouponCheck>({ status: 'idle' });
  const couponRequestRef = useRef(0);

  const commit = useCallback((next: CartEntry[]) => {
    itemsRef.current = next;
    setItems(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* current-tab cart remains usable */ }
  }, []);
  useEffect(() => {
    if (!loaded) return;
    const next = restoredRef.current ? normalizeCart(itemsRef.current) : readCart();
    restoredRef.current = true;
    if (JSON.stringify(next) !== JSON.stringify(itemsRef.current)) commit(next);
  }, [products, loaded, commit]);

  useEffect(() => {
    if (operationsState.resetAt === resetAtRef.current) return;
    resetAtRef.current = operationsState.resetAt;
    commit([]);
    setCouponCode('');
    setCouponCheck({ status: 'idle' });
    try { localStorage.removeItem(couponStorageKey); } catch { /* cart remains usable */ }
    setConfirmation('');
    window.clearTimeout(confirmationTimer.current);
  }, [operationsState.resetAt, commit]);

  useEffect(() => () => window.clearTimeout(confirmationTimer.current), []);

  const fingerprint = JSON.stringify(items);
  useEffect(() => {
    const requestId = ++couponRequestRef.current;
    if (!couponCode || !items.length || !loaded) {
      setCouponCheck({ status: 'idle' });
      return;
    }
    setCouponCheck({ status: 'checking' });
    const timer = window.setTimeout(() => {
      void api<CouponQuote>('/api/coupons/quote', {
        method: 'POST',
        body: JSON.stringify({ code: couponCode, items }),
      }).then(quote => {
        if (requestId === couponRequestRef.current) setCouponCheck({ status: 'applied', quote, fingerprint });
      }).catch(cause => {
        if (requestId === couponRequestRef.current) {
          setCouponCheck({ status: 'error', error: cause instanceof Error ? cause.message : 'Coupon could not be checked.' });
        }
      });
    }, 100);
    return () => {
      window.clearTimeout(timer);
      if (couponRequestRef.current === requestId) couponRequestRef.current += 1;
    };
  }, [couponCode, couponRetry, fingerprint, items, loaded, products]);

  const applyCouponCode = useCallback((code: string) => {
    const normalized = code.trim().toUpperCase().slice(0, 32);
    setCouponCode(normalized);
    setCouponCheck(normalized ? { status: 'checking' } : { status: 'idle' });
    setCouponRetry(value => value + 1);
    try {
      if (normalized) localStorage.setItem(couponStorageKey, normalized);
      else localStorage.removeItem(couponStorageKey);
    } catch { /* the current tab remains usable */ }
  }, []);

  const removeCouponCode = useCallback(() => {
    setCouponCode('');
    setCouponCheck({ status: 'idle' });
    try { localStorage.removeItem(couponStorageKey); } catch { /* the current tab remains usable */ }
  }, []);

  const addItem = useCallback((menuItemId: string, quantity = 1) => {
    const item = itemById.get(menuItemId);
    if (!item || !isAvailable(menuItemId) || !Number.isSafeInteger(quantity) || quantity < 1) return false;
    const current = itemsRef.current;
    const existing = current.find(entry => entry.menuItemId === menuItemId);
    if ((existing?.quantity ?? 0) + quantity > maximumQuantity) return false;
    commit(existing
      ? current.map(entry => entry.menuItemId === menuItemId ? { ...entry, quantity: entry.quantity + quantity } : entry)
      : [...current, { menuItemId, quantity }]);
    setConfirmation(`${item.name} added to your order`);
    window.clearTimeout(confirmationTimer.current);
    confirmationTimer.current = window.setTimeout(() => setConfirmation(''), 2200);
    track('cart_item_added', { productId: item.id, quantity, itemCount: current.reduce((sum, entry) => sum + entry.quantity, 0) + quantity });
    return true;
  }, [commit, isAvailable, track]);

  const removeItem = useCallback((menuItemId: string) => {
    const current = itemsRef.current;
    if (!current.some(entry => entry.menuItemId === menuItemId)) return;
    commit(current.filter(entry => entry.menuItemId !== menuItemId));
    track('cart_item_removed', { productId: menuItemId });
  }, [commit, track]);

  const incrementQuantity = useCallback((menuItemId: string) => {
    const current = itemsRef.current;
    const entry = current.find(line => line.menuItemId === menuItemId);
    if (!entry || entry.quantity >= maximumQuantity) return;
    commit(current.map(line => line.menuItemId === menuItemId ? { ...line, quantity: line.quantity + 1 } : line));
    track('cart_quantity_changed', { productId: menuItemId, quantity: entry.quantity + 1, change: 'increment' });
  }, [commit, track]);

  const decrementQuantity = useCallback((menuItemId: string) => {
    const current = itemsRef.current;
    const entry = current.find(line => line.menuItemId === menuItemId);
    if (!entry || entry.quantity <= 1) return;
    commit(current.map(line => line.menuItemId === menuItemId ? { ...line, quantity: line.quantity - 1 } : line));
    track('cart_quantity_changed', { productId: menuItemId, quantity: entry.quantity - 1, change: 'decrement' });
  }, [commit, track]);

  const clearCart = useCallback(() => {
    commit([]);
    removeCouponCode();
    setConfirmation('');
  }, [commit, removeCouponCode]);

  const lines = useMemo(() => items.flatMap(entry => {
    const item = itemById.get(entry.menuItemId);
    return item ? [{ ...entry, item, available: isAvailable(item.id), subtotal: item.price * entry.quantity }] : [];
  }), [items, isAvailable, products]);
  const getSubtotal = useCallback(() => lines.reduce((sum, line) => sum + line.subtotal, 0), [lines]);
  const couponDiscount = couponCheck.status === 'applied' && couponCheck.fingerprint === fingerprint ? couponCheck.quote.discount : 0;
  const taxLines = useMemo(() => calculateInvoiceTax(getSubtotal(), couponDiscount, operationsState.invoiceSettings), [getSubtotal, couponDiscount, operationsState.invoiceSettings]);
  const taxTotal = taxLines.reduce((sum, line) => sum + line.amount, 0);
  const getTotal = useCallback(() => Math.round((getSubtotal() - couponDiscount + taxTotal + Number.EPSILON) * 100) / 100,
    [couponDiscount, getSubtotal, taxTotal]);
  const getItemCount = useCallback(() => items.reduce((sum, entry) => sum + entry.quantity, 0), [items]);
  const dismissConfirmation = useCallback(() => setConfirmation(''), []);

  const value = useMemo<CartApi>(() => ({
    items, lines, confirmation, couponCode, couponStatus: couponCheck.status,
    couponError: couponCheck.status === 'error' ? couponCheck.error : '',
    couponDiscount, taxLines, taxTotal, getSubtotal, getTotal, getItemCount, applyCouponCode, removeCouponCode,
    addItem, removeItem, incrementQuantity, decrementQuantity, clearCart, dismissConfirmation,
  }), [items, lines, confirmation, couponCode, couponCheck, couponDiscount, taxLines, taxTotal, getSubtotal, getTotal, getItemCount, applyCouponCode, removeCouponCode, addItem, removeItem, incrementQuantity, decrementQuantity, clearCart, dismissConfirmation]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartApi {
  const value = useContext(CartContext);
  if (!value) throw new Error('CartProvider is required');
  return value;
}