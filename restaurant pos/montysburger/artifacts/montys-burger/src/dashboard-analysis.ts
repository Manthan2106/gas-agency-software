import type { DemoOrder } from './operations';

export type TrafficDay = {
  date: string;
  sessions: number;
  menuViews: number;
  aiOpens: number;
  handoffs: number;
};

export function analyzeTraffic(days: TrafficDay[]) {
  const totals = days.reduce((sum, day) => ({
    sessions: sum.sessions + day.sessions,
    menuViews: sum.menuViews + day.menuViews,
    aiOpens: sum.aiOpens + day.aiOpens,
    handoffs: sum.handoffs + day.handoffs,
  }), { sessions: 0, menuViews: 0, aiOpens: 0, handoffs: 0 });
  const peakDay = days.reduce<TrafficDay | null>(
    (peak, day) => !peak || day.sessions > peak.sessions ? day : peak, null,
  );
  return {
    totals,
    peakDay,
    handoffRate: totals.sessions > 0 ? totals.handoffs / totals.sessions * 100 : null,
    series: days.map(day => ({ ...day, timestamp: Date.parse(`${day.date}T12:00:00+05:30`) })),
  };
}

export function analyzeWebsiteStatuses(orders: Pick<DemoOrder, 'source' | 'status'>[]) {
  const rows = [
    { status: 'Awaiting manager', count: 0, codes: ['NEW', 'PLACED'] },
    { status: 'Accepted', count: 0, codes: ['ACCEPTED'] },
    { status: 'Preparing', count: 0, codes: ['PREPARING'] },
    { status: 'Ready', count: 0, codes: ['READY'] },
    { status: 'Completed', count: 0, codes: ['COMPLETED'] },
    { status: 'Cancel requested', count: 0, codes: ['CANCEL_REQUESTED'] },
    { status: 'Cancelled', count: 0, codes: ['CANCELLED'] },
  ];
  orders.filter(order => order.source === 'website').forEach(order => {
    const row = rows.find(item => item.codes.includes(order.status));
    if (row) row.count += 1;
  });
  return rows.map(({ status, count }) => ({ status, count }));
}