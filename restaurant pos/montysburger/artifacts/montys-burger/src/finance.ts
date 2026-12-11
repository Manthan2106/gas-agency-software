import { menuItems } from './data';

export type FinanceOrigin = 'DEMO_SYNTHETIC' | 'DEMO_ENTERED';
export type Recurrence = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

export type InventoryItem = {
  id: string;
  name: string;
  category: string;
  unit: string;
  reorderLevel: number;
  updatedAt: string;
};

export type PurchaseRecord = {
  id: string;
  date: string;
  itemId: string;
  itemName: string;
  category: string;
  supplier: string;
  quantity: number;
  unit: string;
  unitCost: number;
  totalCost: number;
  paymentMethod?: string;
  reference?: string;
  received: boolean;
  notes?: string;
  origin: FinanceOrigin;
};

export type InvestmentRecord = {
  id: string;
  date: string;
  name: string;
  category: string;
  amount: number;
  supplier?: string;
  notes?: string;
  origin: FinanceOrigin;
};

export type ExpenseRecord = {
  id: string;
  date: string;
  name: string;
  category: string;
  amount: number;
  recurrence: Recurrence;
  vendor?: string;
  orderId?: string;
  notes?: string;
  origin: FinanceOrigin;
};

export type RecipeComponent = { inventoryItemId: string; quantity: number };
export type ProductRecipe = {
  menuItemId: string;
  components: RecipeComponent[];
  updatedAt: string;
  origin: FinanceOrigin;
};

export type SaleIngredientUsage = {
  inventoryItemId: string;
  itemName: string;
  quantity: number;
  unit: string;
  unitCost: number;
  totalCost: number;
  costKnown: boolean;
};

export type SaleLine = {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  revenue: number;
  cogs: number;
  recipeConfigured: boolean;
  ingredientUsage: SaleIngredientUsage[];
};

export type SaleRecord = {
  id: string;
  orderId: string;
  tokenNumber: string;
  date: string;
  source: string;
  orderType?: string;
  revenue: number;
  cogs: number;
  items: SaleLine[];
  origin: FinanceOrigin;
};

export type WastageRecord = {
  id: string;
  date: string;
  itemId: string;
  itemName: string;
  quantity: number;
  unit: string;
  unitCost: number;
  totalCost: number;
  reason: string;
  notes?: string;
  origin: FinanceOrigin;
};

export type StockAdjustment = {
  id: string;
  date: string;
  itemId: string;
  itemName: string;
  quantityDelta: number;
  unit: string;
  unitCost: number;
  reason: string;
  notes?: string;
  origin: FinanceOrigin;
};

export type FinanceState = {
  version: 1;
  resetAt: string;
  items: InventoryItem[];
  recipes: ProductRecipe[];
  purchases: PurchaseRecord[];
  investments: InvestmentRecord[];
  expenses: ExpenseRecord[];
  sales: SaleRecord[];
  wastage: WastageRecord[];
  adjustments: StockAdjustment[];
};

export type FinanceOrderInput = {
  id: string;
  tokenNumber: string;
  source: string;
  orderType?: string;
  status: string;
  completedAt?: string;
  total: number;
  discount?: number;
  subtotal?: number;
  verificationStatus?: string;
  items: Array<{
    menuItemId: string;
    name: string;
    quantity: number;
    unitPrice?: number;
    subtotal?: number;
  }>;
};

const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const makeId = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;
const isoDaysAgo = (timestamp: string, days: number) => new Date(Date.parse(timestamp) - days * 86_400_000).toISOString();
const dayKey = (value: string) => value.slice(0, 10);
const validPositive = (value: number) => Number.isFinite(value) && value > 0;
const byDateDesc = <T extends { date: string }>(a: T, b: T) => b.date.localeCompare(a.date);

const initialInventory: Array<Omit<InventoryItem, 'updatedAt'>> = [
  { id: 'ingredient-chicken-patty', name: 'Chicken Patties', category: 'Protein', unit: 'pcs', reorderLevel: 12 },
  { id: 'ingredient-burger-bun', name: 'Burger Buns', category: 'Bread', unit: 'pcs', reorderLevel: 12 },
  { id: 'ingredient-cheese-slice', name: 'Cheese Slices', category: 'Dairy', unit: 'slices', reorderLevel: 20 },
  { id: 'ingredient-house-sauce', name: 'House Sauce', category: 'Sauces', unit: 'g', reorderLevel: 250 },
  { id: 'ingredient-pickles', name: 'Pickles', category: 'Produce', unit: 'g', reorderLevel: 120 },
  { id: 'ingredient-burger-box', name: 'Burger Boxes', category: 'Packaging', unit: 'boxes', reorderLevel: 12 },
  { id: 'ingredient-paneer-patty', name: 'Paneer Patties', category: 'Protein', unit: 'pcs', reorderLevel: 8 },
  { id: 'ingredient-bang-bang-dip', name: 'Bang Bang Dip Portions', category: 'Add-ons', unit: 'portions', reorderLevel: 5 },
  { id: 'ingredient-cheesy-dip', name: 'Cheesy Dip Portions', category: 'Add-ons', unit: 'portions', reorderLevel: 5 },
  { id: 'ingredient-fries-small', name: 'Crinkle Fries — Small Portions', category: 'Sides', unit: 'portions', reorderLevel: 8 },
  { id: 'ingredient-fries-full', name: 'Crinkle Fries — Full Portions', category: 'Sides', unit: 'portions', reorderLevel: 6 },
  { id: 'ingredient-peri-fries-small', name: 'Peri Peri Fries — Small Portions', category: 'Sides', unit: 'portions', reorderLevel: 8 },
  { id: 'ingredient-peri-fries-full', name: 'Peri Peri Fries — Full Portions', category: 'Sides', unit: 'portions', reorderLevel: 6 },
];

const recipeSpecs: Array<[string, Array<[string, number]>]> = [
  ['MENU_ITEM_001', [['ingredient-chicken-patty', 1], ['ingredient-burger-bun', 1], ['ingredient-cheese-slice', 1], ['ingredient-house-sauce', 10], ['ingredient-pickles', 8], ['ingredient-burger-box', 1]]],
  ['MENU_ITEM_002', [['ingredient-chicken-patty', 2], ['ingredient-burger-bun', 1], ['ingredient-cheese-slice', 2], ['ingredient-house-sauce', 20], ['ingredient-pickles', 15], ['ingredient-burger-box', 1]]],
  ['MENU_ITEM_003', [['ingredient-paneer-patty', 1], ['ingredient-burger-bun', 1], ['ingredient-cheese-slice', 1], ['ingredient-house-sauce', 10], ['ingredient-pickles', 8], ['ingredient-burger-box', 1]]],
  ['MENU_ITEM_004', [['ingredient-bang-bang-dip', 1]]],
  ['MENU_ITEM_005', [['ingredient-cheesy-dip', 1]]],
  ['MENU_ITEM_006', [['ingredient-fries-small', 1]]],
  ['MENU_ITEM_007', [['ingredient-peri-fries-small', 1]]],
  ['MENU_ITEM_008', [['ingredient-fries-full', 1]]],
  ['MENU_ITEM_009', [['ingredient-peri-fries-full', 1]]],
];

const seedPurchases: Array<{
  itemId: string; supplier: string; quantity: number; totalCost: number; category: string; daysAgo: number;
}> = [
  { itemId: 'ingredient-chicken-patty', supplier: 'ABC Foods', quantity: 60, totalCost: 4200, category: 'Protein', daysAgo: 8 },
  { itemId: 'ingredient-burger-bun', supplier: 'Fresh Bakery', quantity: 60, totalCost: 1080, category: 'Bread', daysAgo: 8 },
  { itemId: 'ingredient-cheese-slice', supplier: 'XYZ Dairy', quantity: 100, totalCost: 1100, category: 'Dairy', daysAgo: 7 },
  { itemId: 'ingredient-house-sauce', supplier: 'House Prep', quantity: 2000, totalCost: 900, category: 'Sauces', daysAgo: 7 },
  { itemId: 'ingredient-pickles', supplier: 'Farm Fresh', quantity: 1000, totalCost: 300, category: 'Produce', daysAgo: 7 },
  { itemId: 'ingredient-burger-box', supplier: 'PackPro', quantity: 60, totalCost: 480, category: 'Packaging', daysAgo: 6 },
  { itemId: 'ingredient-paneer-patty', supplier: 'ABC Foods', quantity: 20, totalCost: 1300, category: 'Protein', daysAgo: 6 },
  { itemId: 'ingredient-bang-bang-dip', supplier: 'House Prep', quantity: 6, totalCost: 54, category: 'Add-ons', daysAgo: 5 },
  { itemId: 'ingredient-cheesy-dip', supplier: 'House Prep', quantity: 20, totalCost: 180, category: 'Add-ons', daysAgo: 5 },
  { itemId: 'ingredient-fries-small', supplier: 'Frozen Foods', quantity: 40, totalCost: 800, category: 'Sides', daysAgo: 4 },
  { itemId: 'ingredient-fries-full', supplier: 'Frozen Foods', quantity: 30, totalCost: 900, category: 'Sides', daysAgo: 4 },
  { itemId: 'ingredient-peri-fries-small', supplier: 'Frozen Foods', quantity: 40, totalCost: 880, category: 'Sides', daysAgo: 3 },
  { itemId: 'ingredient-peri-fries-full', supplier: 'Frozen Foods', quantity: 30, totalCost: 990, category: 'Sides', daysAgo: 3 },
];

export function createFinanceSeed(resetAt: string, completedOrders: FinanceOrderInput[] = []): FinanceState {
  const now = Date.parse(resetAt);
  const items = initialInventory.map(item => ({ ...item, updatedAt: resetAt }));
  let finance: FinanceState = {
    version: 1,
    resetAt,
    items,
    recipes: recipeSpecs.filter(([menuItemId]) => menuItems.some(item => item.id === menuItemId)).map(([menuItemId, components]) => ({
      menuItemId,
      components: components.map(([inventoryItemId, quantity]) => ({ inventoryItemId, quantity })),
      updatedAt: resetAt,
      origin: 'DEMO_SYNTHETIC',
    })),
    purchases: seedPurchases.flatMap((spec, index) => {
      const item = items.find(entry => entry.id === spec.itemId);
      if (!item) return [];
      const date = isoDaysAgo(resetAt, spec.daysAgo);
      return [{
        id: `seed-purchase-${String(index + 1).padStart(2, '0')}`,
        date,
        itemId: item.id,
        itemName: item.name,
        category: spec.category,
        supplier: spec.supplier,
        quantity: spec.quantity,
        unit: item.unit,
        unitCost: roundMoney(spec.totalCost / spec.quantity),
        totalCost: spec.totalCost,
        received: true,
        notes: 'Illustrative opening purchase.',
        origin: 'DEMO_SYNTHETIC' as const,
      }];
    }),
    investments: [
      { id: 'seed-investment-equipment', date: isoDaysAgo(resetAt, 26), name: 'Grill and cold-storage setup', category: 'Equipment', amount: 25000, notes: 'Illustrative one-time setup cost.', origin: 'DEMO_SYNTHETIC' },
      { id: 'seed-investment-technology', date: isoDaysAgo(resetAt, 23), name: 'Online ordering setup', category: 'Technology', amount: 12000, notes: 'Illustrative technology investment.', origin: 'DEMO_SYNTHETIC' },
      { id: 'seed-investment-marketing', date: isoDaysAgo(resetAt, 17), name: 'Launch promotion', category: 'Marketing', amount: 6000, notes: 'Illustrative launch investment.', origin: 'DEMO_SYNTHETIC' },
    ],
    expenses: [],
    sales: [],
    wastage: [],
    adjustments: [],
  };
  for (const order of [...completedOrders].sort((a, b) => (a.completedAt || '').localeCompare(b.completedAt || ''))) {
    finance = recordCompletedSale(finance, order);
  }
  const paneer = finance.items.find(item => item.id === 'ingredient-paneer-patty');
  if (paneer) {
    finance.wastage = [{
      id: 'seed-wastage-paneer',
      date: isoDaysAgo(resetAt, 2),
      itemId: paneer.id,
      itemName: paneer.name,
      quantity: 1,
      unit: paneer.unit,
      unitCost: weightedAverageUnitCost(finance, paneer.id),
      totalCost: weightedAverageUnitCost(finance, paneer.id),
      reason: 'Expired',
      notes: 'Illustrative wastage entry.',
      origin: 'DEMO_SYNTHETIC',
    }];
  }
  const deliveryOrder = completedOrders.find(order => order.source === 'delivery');
  finance.expenses = [
    { id: 'seed-expense-rent', date: new Date(Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), 1)).toISOString(), name: 'Kitchen rent', category: 'Rent', amount: 9000, recurrence: 'monthly', vendor: 'Property', notes: 'Illustrative recurring expense.', origin: 'DEMO_SYNTHETIC' },
    { id: 'seed-expense-staff', date: new Date(Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), 1)).toISOString(), name: 'Staff wages', category: 'Staff', amount: 12500, recurrence: 'monthly', notes: 'Illustrative recurring expense.', origin: 'DEMO_SYNTHETIC' },
    { id: 'seed-expense-electricity', date: isoDaysAgo(resetAt, 2), name: 'Electricity', category: 'Utilities', amount: 1250, recurrence: 'none', vendor: 'Utility provider', origin: 'DEMO_SYNTHETIC' },
    { id: 'seed-expense-hosting', date: isoDaysAgo(resetAt, 10), name: 'Website hosting', category: 'Technology', amount: 850, recurrence: 'monthly', vendor: 'Hosting provider', notes: 'Illustrative recurring expense.', origin: 'DEMO_SYNTHETIC' },
    ...(deliveryOrder ? [{
      id: 'seed-expense-delivery',
      date: deliveryOrder.completedAt || resetAt,
      name: `Delivery for ${deliveryOrder.tokenNumber}`,
      category: 'Delivery',
      amount: 95,
      recurrence: 'none' as const,
      orderId: deliveryOrder.id,
      notes: 'Illustrative order-linked delivery cost.',
      origin: 'DEMO_SYNTHETIC' as const,
    }] : []),
  ];
  return finance;
}

export function weightedAverageUnitCost(state: FinanceState, itemId: string): number {
  let quantity = 0;
  let value = 0;
  for (const purchase of state.purchases) {
    if (purchase.itemId !== itemId || !purchase.received) continue;
    quantity += purchase.quantity;
    value += purchase.totalCost;
  }
  for (const adjustment of state.adjustments) {
    if (adjustment.itemId !== itemId || adjustment.quantityDelta <= 0) continue;
    quantity += adjustment.quantityDelta;
    value += adjustment.quantityDelta * adjustment.unitCost;
  }
  return quantity > 0 ? roundMoney(value / quantity) : 0;
}

export function currentStockQuantity(state: FinanceState, itemId: string): number {
  const received = state.purchases
    .filter(purchase => purchase.itemId === itemId && purchase.received)
    .reduce((sum, purchase) => sum + purchase.quantity, 0);
  const adjusted = state.adjustments
    .filter(adjustment => adjustment.itemId === itemId)
    .reduce((sum, adjustment) => sum + adjustment.quantityDelta, 0);
  const used = state.sales.flatMap(sale => sale.items.flatMap(line => line.ingredientUsage))
    .filter(usage => usage.inventoryItemId === itemId)
    .reduce((sum, usage) => sum + usage.quantity, 0);
  const wasted = state.wastage
    .filter(entry => entry.itemId === itemId)
    .reduce((sum, entry) => sum + entry.quantity, 0);
  return received + adjusted - used - wasted;
}

export function stockRows(state: FinanceState) {
  return state.items.map(item => {
    const purchased = state.purchases.filter(purchase => purchase.itemId === item.id && purchase.received)
      .reduce((sum, purchase) => sum + purchase.quantity, 0);
    const used = state.sales.flatMap(sale => sale.items.flatMap(line => line.ingredientUsage))
      .filter(usage => usage.inventoryItemId === item.id)
      .reduce((sum, usage) => sum + usage.quantity, 0);
    const wasted = state.wastage.filter(entry => entry.itemId === item.id)
      .reduce((sum, entry) => sum + entry.quantity, 0);
    const current = currentStockQuantity(state, item.id);
    const unitCost = weightedAverageUnitCost(state, item.id);
    return {
      ...item, purchased, used, wasted, current, unitCost,
      currentValue: roundMoney(Math.max(0, current) * unitCost),
      status: current <= 0 ? 'OUT' as const : current <= item.reorderLevel ? 'LOW' as const : 'IN STOCK' as const,
    };
  });
}

export function recordCompletedSale(state: FinanceState, order: FinanceOrderInput): FinanceState {
  if (order.status !== 'COMPLETED' || state.sales.some(sale => sale.orderId === order.id)) return state;
  const recipes = new Map(state.recipes.map(recipe => [recipe.menuItemId, recipe]));
  const rawLines = order.items.map(line => {
    const recipe = recipes.get(line.menuItemId);
    const ingredientUsage: SaleIngredientUsage[] = (recipe?.components || []).flatMap(component => {
      const item = state.items.find(entry => entry.id === component.inventoryItemId);
      if (!item || !validPositive(component.quantity)) return [];
      const unitCost = weightedAverageUnitCost(state, item.id);
      const usageQuantity = component.quantity * line.quantity;
      return [{
        inventoryItemId: item.id,
        itemName: item.name,
        quantity: usageQuantity,
        unit: item.unit,
        unitCost,
        totalCost: roundMoney(usageQuantity * unitCost),
        costKnown: unitCost > 0,
      }];
    });
    return {
      line,
      recipeConfigured: Boolean(recipe?.components.length),
      ingredientUsage,
      cogs: roundMoney(ingredientUsage.reduce((sum, entry) => sum + entry.totalCost, 0)),
    };
  });
  const rawSubtotal = order.subtotal ?? rawLines.reduce((sum, row) => sum + (row.line.subtotal ?? (row.line.unitPrice ?? 0) * row.line.quantity), 0);
  const revenue = roundMoney(order.total);
  let allocated = 0;
  const items: SaleLine[] = rawLines.map((row, index) => {
    const listedRevenue = row.line.subtotal ?? (row.line.unitPrice ?? 0) * row.line.quantity;
    const lineRevenue = index === rawLines.length - 1
      ? roundMoney(revenue - allocated)
      : roundMoney(rawSubtotal > 0 ? revenue * listedRevenue / rawSubtotal : 0);
    allocated += lineRevenue;
    return {
      menuItemId: row.line.menuItemId,
      name: row.line.name,
      quantity: row.line.quantity,
      unitPrice: row.line.unitPrice ?? 0,
      revenue: lineRevenue,
      cogs: row.cogs,
      recipeConfigured: row.recipeConfigured,
      ingredientUsage: row.ingredientUsage,
    };
  });
  const cogs = roundMoney(items.reduce((sum, line) => sum + line.cogs, 0));
  const sale: SaleRecord = {
    id: `sale-${order.id}`,
    orderId: order.id,
    tokenNumber: order.tokenNumber,
    date: order.completedAt || new Date().toISOString(),
    source: order.source,
    orderType: order.orderType,
    revenue,
    cogs,
    items,
    origin: order.verificationStatus === 'DEMO_SYNTHETIC' ? 'DEMO_SYNTHETIC' : 'DEMO_ENTERED',
  };
  return { ...state, sales: [...state.sales, sale] };
}

export function mergeFinance(a: FinanceState | undefined, b: FinanceState | undefined): FinanceState | undefined {
  if (!a) return b;
  if (!b) return a;
  if (a.resetAt !== b.resetAt) return a.resetAt > b.resetAt ? a : b;
  const mergeById = <T extends { id: string }>(left: T[], right: T[]) => {
    const entries = new Map(left.map(entry => [entry.id, entry]));
    right.forEach(entry => { if (!entries.has(entry.id)) entries.set(entry.id, entry); });
    return [...entries.values()];
  };
  const itemMap = new Map(a.items.map(item => [item.id, item]));
  b.items.forEach(item => {
    const existing = itemMap.get(item.id);
    if (!existing || item.updatedAt > existing.updatedAt) itemMap.set(item.id, item);
  });
  const recipeMap = new Map(a.recipes.map(recipe => [recipe.menuItemId, recipe]));
  b.recipes.forEach(recipe => {
    const existing = recipeMap.get(recipe.menuItemId);
    if (!existing || recipe.updatedAt > existing.updatedAt) recipeMap.set(recipe.menuItemId, recipe);
  });
  return {
    ...a,
    items: [...itemMap.values()],
    recipes: [...recipeMap.values()],
    purchases: mergeById(a.purchases, b.purchases),
    investments: mergeById(a.investments, b.investments),
    expenses: mergeById(a.expenses, b.expenses),
    sales: mergeById(a.sales, b.sales),
    wastage: mergeById(a.wastage, b.wastage),
    adjustments: mergeById(a.adjustments, b.adjustments),
  };
}

export function addPurchase(state: FinanceState, input: {
  date: string; itemId?: string; itemName?: string; category: string; supplier: string;
  quantity: number; unit?: string; totalCost: number; paymentMethod?: string; reference?: string;
  received: boolean; notes?: string;
}, timestamp = new Date().toISOString()): FinanceState {
  if (!validPositive(input.quantity)) throw new Error('Enter a quantity greater than zero.');
  if (!Number.isFinite(input.totalCost) || input.totalCost < 0) throw new Error('Enter a valid total cost.');
  const found = input.itemId ? state.items.find(item => item.id === input.itemId) : undefined;
  const itemName = (found?.name || input.itemName || '').trim();
  if (!itemName) throw new Error('Choose an inventory item or enter a new item name.');
  const itemId = found?.id || makeId('ingredient');
  const unit = found?.unit || input.unit?.trim() || '';
  if (!unit) throw new Error('Choose a unit for the new inventory item.');
  const category = (found?.category || input.category || 'Other').trim();
  const newItem: InventoryItem | null = found ? null : {
    id: itemId, name: itemName, category, unit, reorderLevel: 0, updatedAt: timestamp,
  };
  const purchase: PurchaseRecord = {
    id: makeId('purchase'),
    date: new Date(`${input.date}T12:00:00.000Z`).toISOString(),
    itemId, itemName, category,
    supplier: input.supplier.trim() || 'Unspecified supplier',
    quantity: input.quantity, unit,
    unitCost: roundMoney(input.totalCost / input.quantity),
    totalCost: roundMoney(input.totalCost),
    paymentMethod: input.paymentMethod?.trim() || undefined,
    reference: input.reference?.trim() || undefined,
    received: input.received,
    notes: input.notes?.trim() || undefined,
    origin: 'DEMO_ENTERED',
  };
  return {
    ...state,
    items: newItem ? [...state.items, newItem] : state.items,
    purchases: [purchase, ...state.purchases],
  };
}

export function updatePurchase(state: FinanceState, purchaseId: string, input: Parameters<typeof addPurchase>[1]): FinanceState {
  const existing = state.purchases.find(purchase => purchase.id === purchaseId);
  if (!existing) throw new Error('That purchase is no longer available.');
  const withoutExisting = { ...state, purchases: state.purchases.filter(purchase => purchase.id !== purchaseId) };
  const candidate = addPurchase(withoutExisting, input);
  const replacement = candidate.purchases[0];
  const purchases = candidate.purchases.map(purchase => purchase.id === replacement.id ? { ...replacement, id: purchaseId } : purchase);
  const next = { ...candidate, purchases };
  for (const item of next.items) {
    if (currentStockQuantity(next, item.id) < 0) throw new Error('This edit would put stock below zero because recorded sales or wastage already used it.');
  }
  return next;
}

export function deletePurchase(state: FinanceState, purchaseId: string): FinanceState {
  const next = { ...state, purchases: state.purchases.filter(purchase => purchase.id !== purchaseId) };
  if (next.purchases.length === state.purchases.length) return state;
  for (const item of next.items) {
    if (currentStockQuantity(next, item.id) < 0) throw new Error('This purchase cannot be removed because recorded sales or wastage already used that stock.');
  }
  return next;
}

export function addInvestment(state: FinanceState, input: {
  date: string; name: string; category: string; amount: number; supplier?: string; notes?: string;
}): FinanceState {
  if (!input.name.trim()) throw new Error('Enter an investment name.');
  if (!input.category.trim()) throw new Error('Choose or enter an investment category.');
  if (!validPositive(input.amount)) throw new Error('Enter an amount greater than zero.');
  return {
    ...state,
    investments: [{
      id: makeId('investment'), date: new Date(`${input.date}T12:00:00.000Z`).toISOString(),
      name: input.name.trim(), category: input.category.trim(), amount: roundMoney(input.amount),
      supplier: input.supplier?.trim() || undefined, notes: input.notes?.trim() || undefined,
      origin: 'DEMO_ENTERED',
    }, ...state.investments],
  };
}

export function addExpense(state: FinanceState, input: {
  date: string; name: string; category: string; amount: number; recurrence: Recurrence;
  vendor?: string; orderId?: string; notes?: string;
}): FinanceState {
  if (!input.name.trim()) throw new Error('Enter an expense name.');
  if (!input.category.trim()) throw new Error('Choose or enter an expense category.');
  if (!validPositive(input.amount)) throw new Error('Enter an amount greater than zero.');
  return {
    ...state,
    expenses: [{
      id: makeId('expense'), date: new Date(`${input.date}T12:00:00.000Z`).toISOString(),
      name: input.name.trim(), category: input.category.trim(), amount: roundMoney(input.amount),
      recurrence: input.recurrence, vendor: input.vendor?.trim() || undefined,
      orderId: input.orderId || undefined, notes: input.notes?.trim() || undefined, origin: 'DEMO_ENTERED',
    }, ...state.expenses],
  };
}

export function updateExpense(state: FinanceState, expenseId: string, input: Parameters<typeof addExpense>[1]): FinanceState {
  if (!state.expenses.some(expense => expense.id === expenseId)) throw new Error('That expense is no longer available.');
  const candidate = addExpense({ ...state, expenses: state.expenses.filter(expense => expense.id !== expenseId) }, input);
  const replacement = candidate.expenses[0];
  return { ...candidate, expenses: candidate.expenses.map(expense => expense.id === replacement.id ? { ...replacement, id: expenseId } : expense) };
}

export function deleteExpense(state: FinanceState, expenseId: string): FinanceState {
  return { ...state, expenses: state.expenses.filter(expense => expense.id !== expenseId) };
}

export function recordWastage(state: FinanceState, input: {
  itemId: string; quantity: number; reason: string; date: string; notes?: string;
}): FinanceState {
  const item = state.items.find(entry => entry.id === input.itemId);
  if (!item) throw new Error('Choose an inventory item.');
  if (!validPositive(input.quantity)) throw new Error('Enter a quantity greater than zero.');
  if (!input.reason.trim()) throw new Error('Choose a wastage reason.');
  if (input.quantity > currentStockQuantity(state, item.id)) throw new Error('Wastage cannot exceed current stock.');
  const unitCost = weightedAverageUnitCost(state, item.id);
  const entry: WastageRecord = {
    id: makeId('waste'), date: new Date(`${input.date}T12:00:00.000Z`).toISOString(),
    itemId: item.id, itemName: item.name, quantity: input.quantity, unit: item.unit,
    unitCost, totalCost: roundMoney(input.quantity * unitCost), reason: input.reason.trim(),
    notes: input.notes?.trim() || undefined, origin: 'DEMO_ENTERED',
  };
  return { ...state, wastage: [entry, ...state.wastage] };
}

export function updateWastage(state: FinanceState, wastageId: string, input: Parameters<typeof recordWastage>[1]): FinanceState {
  if (!state.wastage.some(entry => entry.id === wastageId)) throw new Error('That wastage entry is no longer available.');
  const withoutExisting = { ...state, wastage: state.wastage.filter(entry => entry.id !== wastageId) };
  const candidate = recordWastage(withoutExisting, input);
  const replacement = candidate.wastage[0];
  return { ...candidate, wastage: candidate.wastage.map(entry => entry.id === replacement.id ? { ...replacement, id: wastageId } : entry) };
}

export function deleteWastage(state: FinanceState, wastageId: string): FinanceState {
  return { ...state, wastage: state.wastage.filter(entry => entry.id !== wastageId) };
}

export function adjustStock(state: FinanceState, input: {
  itemId: string; quantityDelta: number; reason: string; date: string; unitCost?: number; notes?: string;
}): FinanceState {
  const item = state.items.find(entry => entry.id === input.itemId);
  if (!item) throw new Error('Choose an inventory item.');
  if (!Number.isFinite(input.quantityDelta) || input.quantityDelta === 0) throw new Error('Enter a non-zero stock adjustment.');
  if (!input.reason.trim()) throw new Error('Enter an adjustment reason.');
  if (currentStockQuantity(state, item.id) + input.quantityDelta < 0) throw new Error('Adjustment cannot reduce stock below zero.');
  const unitCost = input.unitCost !== undefined && input.unitCost >= 0
    ? roundMoney(input.unitCost) : weightedAverageUnitCost(state, item.id);
  const adjustment: StockAdjustment = {
    id: makeId('adjustment'), date: new Date(`${input.date}T12:00:00.000Z`).toISOString(),
    itemId: item.id, itemName: item.name, quantityDelta: input.quantityDelta,
    unit: item.unit, unitCost, reason: input.reason.trim(),
    notes: input.notes?.trim() || undefined, origin: 'DEMO_ENTERED',
  };
  return { ...state, adjustments: [adjustment, ...state.adjustments] };
}

export function updateInventorySettings(state: FinanceState, itemId: string, reorderLevel: number, timestamp = new Date().toISOString()): FinanceState {
  if (!Number.isFinite(reorderLevel) || reorderLevel < 0) throw new Error('Reorder level cannot be negative.');
  return {
    ...state,
    items: state.items.map(item => item.id === itemId ? { ...item, reorderLevel, updatedAt: timestamp } : item),
  };
}

export function saveRecipe(state: FinanceState, menuItemId: string, components: RecipeComponent[], timestamp = new Date().toISOString()): FinanceState {
  if (!menuItems.some(item => item.id === menuItemId)) throw new Error('Choose a menu product.');
  if (!components.length) throw new Error('Add at least one ingredient to the recipe.');
  const combined = new Map<string, number>();
  for (const component of components) {
    if (!state.items.some(item => item.id === component.inventoryItemId)) throw new Error('A recipe ingredient is no longer in stock items.');
    if (!validPositive(component.quantity)) throw new Error('Recipe quantities must be greater than zero.');
    combined.set(component.inventoryItemId, (combined.get(component.inventoryItemId) || 0) + component.quantity);
  }
  const recipe: ProductRecipe = {
    menuItemId,
    components: [...combined.entries()].map(([inventoryItemId, quantity]) => ({ inventoryItemId, quantity })),
    updatedAt: timestamp,
    origin: 'DEMO_ENTERED',
  };
  return {
    ...state,
    recipes: [...state.recipes.filter(item => item.menuItemId !== menuItemId), recipe],
  };
}

export function expenseAmountInRange(expense: ExpenseRecord, startDate: string, endDate: string): number {
  const start = Date.parse(`${startDate}T00:00:00.000Z`);
  const end = Date.parse(`${endDate}T00:00:00.000Z`);
  const expenseStart = Date.parse(`${dayKey(expense.date)}T00:00:00.000Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return 0;
  if (expense.recurrence === 'none') return expenseStart >= start && expenseStart <= end ? expense.amount : 0;
  let total = 0;
  for (let cursor = Math.max(start, expenseStart); cursor <= end; cursor += 86_400_000) {
    const date = new Date(cursor);
    const daysInMonth = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    const daysInYear = new Date(Date.UTC(date.getUTCFullYear(), 11, 31)).getUTCDate() === 366 ? 366 : 365;
    const dailyRate = expense.recurrence === 'daily' ? expense.amount
      : expense.recurrence === 'weekly' ? expense.amount / 7
        : expense.recurrence === 'monthly' ? expense.amount / daysInMonth
          : expense.amount / daysInYear;
    total += dailyRate;
  }
  return roundMoney(total);
}

export type FinancePeriod = { startDate: string; endDate: string };

export function financeMetrics(state: FinanceState, period: FinancePeriod) {
  const inRange = (date: string) => dayKey(date) >= period.startDate && dayKey(date) <= period.endDate;
  const sales = state.sales.filter(sale => inRange(sale.date));
  const purchases = state.purchases.filter(purchase => inRange(purchase.date));
  const investments = state.investments.filter(investment => inRange(investment.date));
  const expenses = state.expenses.map(expense => ({ expense, amount: expenseAmountInRange(expense, period.startDate, period.endDate) }))
    .filter(entry => entry.amount > 0);
  const wastage = state.wastage.filter(entry => inRange(entry.date));
  const revenue = roundMoney(sales.reduce((sum, sale) => sum + sale.revenue, 0));
  const cogs = roundMoney(sales.reduce((sum, sale) => sum + sale.cogs, 0));
  const grossProfit = roundMoney(revenue - cogs);
  const deliveryCosts = roundMoney(expenses.filter(({ expense }) => expense.category.toLowerCase().includes('delivery'))
    .reduce((sum, entry) => sum + entry.amount, 0));
  const otherExpenses = roundMoney(expenses.filter(({ expense }) => !expense.category.toLowerCase().includes('delivery'))
    .reduce((sum, entry) => sum + entry.amount, 0));
  const wasteValue = roundMoney(wastage.reduce((sum, entry) => sum + entry.totalCost, 0));
  const estimatedOperatingProfit = roundMoney(grossProfit - deliveryCosts - otherExpenses - wasteValue);
  const totalInvested = roundMoney(
    state.purchases.reduce((sum, purchase) => sum + purchase.totalCost, 0) +
    state.investments.reduce((sum, investment) => sum + investment.amount, 0),
  );
  const investmentThisPeriod = roundMoney(
    purchases.reduce((sum, purchase) => sum + purchase.totalCost, 0) +
    investments.reduce((sum, investment) => sum + investment.amount, 0),
  );
  const investmentBreakdown = new Map<string, number>([
    ['Inventory purchases', 0], ['Equipment / one-time costs', 0], ['Packaging', 0],
    ['Technology', 0], ['Marketing', 0], ['Delivery / logistics', 0], ['Maintenance', 0], ['Other', 0],
  ]);
  for (const purchase of state.purchases) {
    const category = purchase.category.toLowerCase();
    const key = category.includes('packag') ? 'Packaging' : 'Inventory purchases';
    investmentBreakdown.set(key, roundMoney((investmentBreakdown.get(key) || 0) + purchase.totalCost));
  }
  for (const investment of state.investments) {
    const category = investment.category.toLowerCase();
    const key = category.includes('equipment') || category.includes('one-time') ? 'Equipment / one-time costs'
      : category.includes('packag') ? 'Packaging'
        : category.includes('tech') || category.includes('software') ? 'Technology'
          : category.includes('market') || category.includes('advert') ? 'Marketing'
            : category.includes('delivery') || category.includes('logistic') ? 'Delivery / logistics'
              : category.includes('maint') || category.includes('repair') ? 'Maintenance' : 'Other';
    investmentBreakdown.set(key, roundMoney((investmentBreakdown.get(key) || 0) + investment.amount));
  }
  const allStock = stockRows(state);
  const currentStockValue = roundMoney(allStock.reduce((sum, item) => sum + item.currentValue, 0));
  const productMap = new Map<string, {
    menuItemId: string; name: string; units: number; revenue: number; cogs: number;
  }>();
  for (const sale of sales) {
    for (const line of sale.items) {
      const current = productMap.get(line.menuItemId) || { menuItemId: line.menuItemId, name: line.name, units: 0, revenue: 0, cogs: 0 };
      current.units += line.quantity;
      current.revenue = roundMoney(current.revenue + line.revenue);
      current.cogs = roundMoney(current.cogs + line.cogs);
      productMap.set(line.menuItemId, current);
    }
  }
  const products = [...productMap.values()].map(item => ({
    ...item,
    grossProfit: roundMoney(item.revenue - item.cogs),
    margin: item.revenue ? (item.revenue - item.cogs) / item.revenue * 100 : 0,
    averageSellingPrice: item.units ? roundMoney(item.revenue / item.units) : 0,
  }));
  const sourceMap = new Map<string, { source: string; revenue: number; cogs: number; delivery: number }>();
  for (const sale of sales) {
    const source = sale.orderType === 'dine_in' ? 'Dine-in'
      : sale.source === 'website' || sale.source === 'demo_web' ? 'Website'
        : sale.source === 'whatsapp' || sale.source === 'whatsapp_demo' ? 'WhatsApp'
          : sale.source === 'delivery' ? 'Delivery'
            : sale.source === 'counter' ? 'Counter' : 'Other';
    const row = sourceMap.get(source) || { source, revenue: 0, cogs: 0, delivery: 0 };
    row.revenue = roundMoney(row.revenue + sale.revenue);
    row.cogs = roundMoney(row.cogs + sale.cogs);
    row.delivery = roundMoney(row.delivery + expenses.filter(entry => entry.expense.orderId === sale.orderId)
      .reduce((sum, entry) => sum + entry.amount, 0));
    sourceMap.set(source, row);
  }
  const purchaseCategories = new Map<string, number>();
  for (const purchase of purchases) purchaseCategories.set(purchase.category, roundMoney((purchaseCategories.get(purchase.category) || 0) + purchase.totalCost));
  const spendMap = new Map<string, number>();
  for (const purchase of purchases) spendMap.set(purchase.category, roundMoney((spendMap.get(purchase.category) || 0) + purchase.totalCost));
  for (const investment of investments) spendMap.set(investment.category, roundMoney((spendMap.get(investment.category) || 0) + investment.amount));
  for (const entry of expenses) spendMap.set(entry.expense.category, roundMoney((spendMap.get(entry.expense.category) || 0) + entry.amount));
  const supplierMap = new Map<string, { supplier: string; spend: number; lastPurchase: string; itemNames: Set<string>; quantities: number; unitCostTotal: number; unitCount: number }>();
  for (const purchase of purchases) {
    const row = supplierMap.get(purchase.supplier) || {
      supplier: purchase.supplier, spend: 0, lastPurchase: purchase.date,
      itemNames: new Set<string>(), quantities: 0, unitCostTotal: 0, unitCount: 0,
    };
    row.spend = roundMoney(row.spend + purchase.totalCost);
    if (purchase.date > row.lastPurchase) row.lastPurchase = purchase.date;
    row.itemNames.add(purchase.itemName);
    row.quantities += purchase.quantity;
    row.unitCostTotal += purchase.totalCost;
    row.unitCount += purchase.quantity;
    supplierMap.set(purchase.supplier, row);
  }
  const totalRevenueAllTime = roundMoney(state.sales.reduce((sum, sale) => sum + sale.revenue, 0));
  const totalCogsAllTime = roundMoney(state.sales.reduce((sum, sale) => sum + sale.cogs, 0));
  const totalExpensesAllTime = roundMoney(state.expenses.reduce((sum, expense) =>
    sum + expenseAmountInRange(expense, dayKey(expense.date), period.endDate), 0));
  const totalWasteAllTime = roundMoney(state.wastage.reduce((sum, entry) => sum + entry.totalCost, 0));
  const lifetimeOperatingProfit = roundMoney(totalRevenueAllTime - totalCogsAllTime - totalExpensesAllTime - totalWasteAllTime);
  return {
    sales,
    purchases,
    investments,
    expenses,
    wastage,
    revenue,
    cogs,
    grossProfit,
    deliveryCosts,
    otherExpenses,
    wasteValue,
    estimatedOperatingProfit,
    totalInvested,
    investmentThisPeriod,
    investmentBreakdown: [...investmentBreakdown.entries()].map(([category, amount]) => ({ category, amount })),
    currentStockValue,
    inventoryPurchased: roundMoney(purchases.reduce((sum, purchase) => sum + purchase.totalCost, 0)),
    inventoryConsumed: cogs,
    roi: totalInvested ? estimatedOperatingProfit / totalInvested * 100 : 0,
    lifetimeRoi: totalInvested ? lifetimeOperatingProfit / totalInvested * 100 : 0,
    salesCount: sales.length,
    unitsSold: sales.reduce((sum, sale) => sum + sale.items.reduce((inner, line) => inner + line.quantity, 0), 0),
    products,
    sources: [...sourceMap.values()].map(row => ({
      ...row, grossProfit: roundMoney(row.revenue - row.cogs),
      operatingContribution: roundMoney(row.revenue - row.cogs - row.delivery),
    })).sort((a, b) => b.revenue - a.revenue),
    purchaseCategories: [...purchaseCategories.entries()].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount),
    spendCategories: [...spendMap.entries()].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount),
    suppliers: [...supplierMap.values()].map(row => ({
      supplier: row.supplier, spend: row.spend, lastPurchase: row.lastPurchase,
      items: [...row.itemNames].sort().join(', '),
      averageUnitCost: row.unitCount ? roundMoney(row.unitCostTotal / row.unitCount) : 0,
    })).sort((a, b) => b.spend - a.spend),
    lowStock: allStock.filter(item => item.current <= item.reorderLevel),
  };
}

export function stockHistory(state: FinanceState, itemId: string) {
  const item = state.items.find(entry => entry.id === itemId);
  if (!item) return [];
  const rows: Array<{ id: string; date: string; label: string; kind: string; quantity: number; unit: string; value: number; origin: FinanceOrigin }> = [];
  state.purchases.filter(entry => entry.itemId === itemId).forEach(entry => rows.push({
    id: entry.id, date: entry.date, label: `Purchase · ${entry.supplier}`, kind: entry.received ? 'Purchase' : 'Awaiting stock',
    quantity: entry.received ? entry.quantity : 0, unit: entry.unit, value: entry.totalCost, origin: entry.origin,
  }));
  state.sales.forEach(sale => sale.items.forEach(line => line.ingredientUsage.filter(usage => usage.inventoryItemId === itemId).forEach(usage => rows.push({
    id: `${sale.id}-${line.menuItemId}-${itemId}`, date: sale.date, label: `Order ${sale.tokenNumber} · ${line.name}`,
    kind: 'Sale usage', quantity: -usage.quantity, unit: usage.unit, value: usage.totalCost, origin: sale.origin,
  }))));
  state.wastage.filter(entry => entry.itemId === itemId).forEach(entry => rows.push({
    id: entry.id, date: entry.date, label: `Wastage · ${entry.reason}`, kind: 'Waste',
    quantity: -entry.quantity, unit: entry.unit, value: entry.totalCost, origin: entry.origin,
  }));
  state.adjustments.filter(entry => entry.itemId === itemId).forEach(entry => rows.push({
    id: entry.id, date: entry.date, label: `Adjustment · ${entry.reason}`, kind: 'Adjustment',
    quantity: entry.quantityDelta, unit: entry.unit, value: roundMoney(Math.abs(entry.quantityDelta) * entry.unitCost), origin: entry.origin,
  }));
  return rows.sort(byDateDesc);
}

export function financePeriodBounds(period: 'today' | 'yesterday' | '7' | '30' | 'month' | 'lastMonth' | 'custom', customStart?: string, customEnd?: string, now = new Date()): FinancePeriod {
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const iso = (date: Date) => date.toISOString().slice(0, 10);
  if (period === 'custom') {
    const startDate = customStart || iso(today);
    return { startDate, endDate: customEnd && customEnd >= startDate ? customEnd : startDate };
  }
  if (period === 'today') return { startDate: iso(today), endDate: iso(today) };
  if (period === 'yesterday') {
    const yesterday = new Date(today.getTime() - 86_400_000);
    return { startDate: iso(yesterday), endDate: iso(yesterday) };
  }
  if (period === 'month') return { startDate: iso(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1))), endDate: iso(today) };
  if (period === 'lastMonth') return {
    startDate: iso(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1))),
    endDate: iso(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 0))),
  };
  const days = period === '7' ? 7 : 30;
  return { startDate: iso(new Date(today.getTime() - (days - 1) * 86_400_000)), endDate: iso(today) };
}

