import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './catalog-types';
import type { DemoOrder, OrderStatus } from './operations';

export type LiveOrder = DemoOrder;
export type LiveOrderRole = 'manager' | 'kitchen';
export type LiveOrderInput = {
  source: 'counter' | 'whatsapp' | 'delivery';
  customerName?: string;
  orderType: 'pickup' | 'dine_in';
  tableInfo?: string;
  notes?: string;
  items: Array<{ menuItemId: string; quantity: number }>;
};

type StatusChange = {
  action?: 'resolve_cancellation';
  approved?: boolean;
  reason?: string;
};

export function useLiveOrders(role: LiveOrderRole) {
  const [orders, setOrders] = useState<LiveOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestId = useRef(0);
  const mutationError = useRef(false);

  const refresh = useCallback(async (silent = false) => {
    const currentRequest = ++requestId.current;
    if (!silent) {
      mutationError.current = false;
      setLoading(true);
      setError('');
    }
    try {
      const response = await api<{ orders: LiveOrder[] }>('/api/staff/orders', { cache: 'no-store' });
      if (currentRequest === requestId.current) {
        setOrders(response.orders);
        if (!mutationError.current) setError('');
      }
    } catch (cause) {
      if (currentRequest === requestId.current) {
        setError(cause instanceof Error ? cause.message : 'Live orders could not be loaded.');
      }
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    setOrders([]);
    void refresh();
    const timer = window.setInterval(() => { void refresh(true); }, 4000);
    const onFocus = () => { void refresh(true); };
    const onVisibility = () => { if (document.visibilityState === 'visible') void refresh(true); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [role, refresh]);

  const acceptResponse = useCallback((updated: LiveOrder) => {
    requestId.current += 1;
    setOrders(current => {
      const exists = current.some(order => order.id === updated.id);
      return exists
        ? current.map(order => order.id === updated.id ? updated : order)
        : [updated, ...current];
    });
    mutationError.current = false;
    setError('');
    return updated;
  }, []);

  const createOrder = useCallback(async (input: LiveOrderInput) => {
    mutationError.current = false;
    setError('');
    try {
      const response = await api<{ order: LiveOrder }>('/api/manager/orders', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      return acceptResponse(response.order);
    } catch (cause) {
      mutationError.current = true;
      setError(cause instanceof Error ? cause.message : 'The live order could not be saved.');
      throw cause;
    }
  }, [acceptResponse]);

  const updateStatus = useCallback(async (
    order: LiveOrder,
    status: OrderStatus,
    extra: StatusChange = {},
  ) => {
    mutationError.current = false;
    setError('');
    const endpoint = role === 'manager' ? '/api/manager' : '/api/kitchen';
    const payload = {
      ...extra,
      ...(extra.action ? {} : { status }),
      expectedRevision: order.revision,
    };
    try {
      const response = await api<{ order: LiveOrder }>(`${endpoint}/orders/${encodeURIComponent(order.id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      return acceptResponse(response.order);
    } catch (cause) {
      mutationError.current = true;
      setError(cause instanceof Error ? cause.message : 'The order could not be updated.');
      void refresh(true);
      throw cause;
    }
  }, [acceptResponse, refresh, role]);

  const resolveCancellation = useCallback(async (order: LiveOrder, approved: boolean) => (
    updateStatus(order, approved ? 'CANCELLED' : order.previousStatus || 'NEW', {
      action: 'resolve_cancellation',
      approved,
    })
  ), [updateStatus]);

  const setPriority = useCallback(async (order: LiveOrder, priority: 'normal' | 'high') => {
    mutationError.current = false;
    setError('');
    try {
      const response = await api<{ order: LiveOrder }>(`/api/manager/orders/${encodeURIComponent(order.id)}/priority`, {
        method: 'PATCH',
        body: JSON.stringify({ priority, expectedRevision: order.revision }),
      });
      return acceptResponse(response.order);
    } catch (cause) {
      mutationError.current = true;
      setError(cause instanceof Error ? cause.message : 'The order priority could not be changed.');
      void refresh(true);
      throw cause;
    }
  }, [acceptResponse, refresh]);

  return { orders, loading, error, refresh, createOrder, updateStatus, resolveCancellation, setPriority };
}
