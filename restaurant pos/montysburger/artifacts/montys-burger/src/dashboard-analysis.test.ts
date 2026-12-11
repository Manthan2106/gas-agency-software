import { describe, expect, it } from 'vitest';
import fixture from '../public/assets/demo/demo-analytics.json';
import { analyzeTraffic, analyzeWebsiteStatuses } from './dashboard-analysis';

describe('owner graph analysis', () => {
  it('derives graph totals from the daily series, not unrelated canonical fixture totals', () => {
    const result = analyzeTraffic(fixture.dailySessions);
    expect(result.totals).toEqual({ sessions: 1163, menuViews: 852, aiOpens: 436, handoffs: 187 });
    expect(result.handoffRate).toBeCloseTo(187 / 1163 * 100);
    expect(result.series).toHaveLength(30);
    expect(result.series.every(day => Number.isFinite(day.timestamp))).toBe(true);
    expect(result.peakDay?.sessions).toBe(Math.max(...fixture.dailySessions.map(day => day.sessions)));
  });
  it('responds to the selected seven-day period', () => {
    expect(analyzeTraffic(fixture.dailySessions.slice(-7)).totals).toEqual({ sessions: 308, menuViews: 232, aiOpens: 119, handoffs: 50 });
  });
  it('does not invent ratios or activity when the daily sample is empty', () => {
    expect(analyzeTraffic([])).toEqual({ totals: { sessions: 0, menuViews: 0, aiOpens: 0, handoffs: 0 }, peakDay: null, handoffRate: null, series: [] });
  });
  it('counts website-only statuses once and keeps fixture orders separate', () => {
    const rows = analyzeWebsiteStatuses([
      { source: 'website', status: 'PLACED' }, { source: 'website', status: 'NEW' },
      { source: 'website', status: 'COMPLETED' }, { source: 'website', status: 'CANCEL_REQUESTED' },
      { source: 'counter', status: 'COMPLETED' }, { source: 'demo_web', status: 'READY' },
    ]);
    expect(rows.find(row => row.status === 'Awaiting manager')?.count).toBe(2);
    expect(rows.find(row => row.status === 'Completed')?.count).toBe(1);
    expect(rows.find(row => row.status === 'Cancel requested')?.count).toBe(1);
    expect(rows.reduce((sum, row) => sum + row.count, 0)).toBe(4);
    expect(analyzeWebsiteStatuses([]).every(row => row.count === 0)).toBe(true);
  });
});