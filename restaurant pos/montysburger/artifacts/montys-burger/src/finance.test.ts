import { describe, expect, it } from 'vitest';
import {
  addExpense, addInvestment, addPurchase, adjustStock, currentStockQuantity,
  financeMetrics, recordCompletedSale, recordWastage, saveRecipe,
  weightedAverageUnitCost, type FinanceState,
} from './finance';

const day = '2026-10-05';
const itemId = 'ingredient-test-bun';

function emptyFinance(): FinanceState {
  return {
    version: 1,
    resetAt: `${day}T12:00:00.000Z`,
    items: [{ id: itemId, name: 'Test buns', category: 'Bread', unit: 'pcs', reorderLevel: 3, updatedAt: `${day}T12:00:00.000Z` }],
    recipes: [],
    purchases: [],
    investments: [],
    expenses: [],
    sales: [],
    wastage: [],
    adjustments: [],
  };
}

function stockedFinance() {
  return addPurchase(emptyFinance(), {
    date: day, itemId, category: 'Bread', supplier: 'Test Bakery', quantity: 10, unit: 'pcs',
    totalCost: 100, received: true,
  });
}

const completedOrder = {
  id: 'order-test-1',
  tokenNumber: 'T001',
  source: 'delivery',
  orderType: 'pickup',
  status: 'COMPLETED',
  completedAt: `${day}T14:00:00.000Z`,
  total: 200,
  subtotal: 200,
  items: [{ menuItemId: 'MENU_ITEM_001', name: 'Test burger', quantity: 1, unitPrice: 200, subtotal: 200 }],
};

describe('finance inventory and ledger calculations', () => {
  it('uses the completed-order recipe once for stock, COGS, and revenue', () => {
    let finance = saveRecipe(stockedFinance(), 'MENU_ITEM_001', [{ inventoryItemId: itemId, quantity: 2 }]);
    finance = recordCompletedSale(finance, completedOrder);
    const repeated = recordCompletedSale(finance, completedOrder);

    expect(repeated.sales).toHaveLength(1);
    expect(repeated.sales[0].revenue).toBe(200);
    expect(repeated.sales[0].cogs).toBe(20);
    expect(currentStockQuantity(repeated, itemId)).toBe(8);
    expect(weightedAverageUnitCost(repeated, itemId)).toBe(10);
  });

  it('calculates period profit, investment, supplier cost, and remaining stock from stored records', () => {
    let finance = saveRecipe(stockedFinance(), 'MENU_ITEM_001', [{ inventoryItemId: itemId, quantity: 2 }]);
    finance = addInvestment(finance, { date: day, name: 'Mixer', category: 'Equipment', amount: 50 });
    finance = addExpense(finance, { date: day, name: 'Delivery run', category: 'Delivery', amount: 20, recurrence: 'none', orderId: completedOrder.id });
    finance = addExpense(finance, { date: day, name: 'Utilities', category: 'Utilities', amount: 10, recurrence: 'none' });
    finance = recordCompletedSale(finance, completedOrder);
    finance = recordWastage(finance, { itemId, quantity: 1, reason: 'Spoiled', date: day });

    const metrics = financeMetrics(finance, { startDate: day, endDate: day });
    expect(metrics.revenue).toBe(200);
    expect(metrics.cogs).toBe(20);
    expect(metrics.grossProfit).toBe(180);
    expect(metrics.deliveryCosts).toBe(20);
    expect(metrics.otherExpenses).toBe(10);
    expect(metrics.wasteValue).toBe(10);
    expect(metrics.estimatedOperatingProfit).toBe(140);
    expect(metrics.totalInvested).toBe(150);
    expect(metrics.roi).toBeCloseTo(93.333, 2);
    expect(metrics.currentStockValue).toBe(70);
    expect(metrics.suppliers[0]).toMatchObject({ supplier: 'Test Bakery', spend: 100, averageUnitCost: 10 });
  });

  it('updates weighted-average cost after an added-stock adjustment and prevents negative counts', () => {
    const finance = adjustStock(stockedFinance(), {
      date: day, itemId, quantityDelta: 10, unitCost: 20, reason: 'Opening count correction',
    });
    expect(weightedAverageUnitCost(finance, itemId)).toBeCloseTo(15, 2);
    expect(currentStockQuantity(finance, itemId)).toBe(20);
    expect(() => adjustStock(finance, { date: day, itemId, quantityDelta: -21, reason: 'Invalid correction' }))
      .toThrow(/below zero/i);
    expect(() => recordWastage(finance, { date: day, itemId, quantity: 21, reason: 'Spoiled' }))
      .toThrow(/exceed current stock/i);
  });
});
