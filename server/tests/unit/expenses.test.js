const {
  computeExpenseSummary,
  computeSettlements,
} = require('../../src/services/history.service');

describe('computeExpenseSummary & computeSettlements', () => {
  const members = [
    { user: 'A', role: 'admin' },
    { user: 'B', role: 'member' },
    { user: 'C', role: 'member' },
  ];
  const names = new Map([
    ['A', 'Nayan'],
    ['B', 'Anudeep'],
    ['C', 'Chiru'],
  ]);
  const items = new Map([
    ['i1', { _id: 'i1', name: 'Body soap', unit: 'litres' }],
    ['i2', { _id: 'i2', name: 'Potato chips', unit: 'pcs' }],
  ]);

  test('computes per-person spend, equal fair share, balances, settlements, and product breakdown', () => {
    const logs = [
      { item: 'i1', boughtBy: 'B', pricePaise: 30000, quantity: 5, boughtAt: '2026-11-12T10:00:00Z' },
      { item: 'i2', boughtBy: 'A', pricePaise: 30000, quantity: 10, boughtAt: '2026-11-12T12:00:00Z' },
      { item: 'i2', boughtBy: 'C', pricePaise: null, quantity: 4, boughtAt: '2026-11-13T10:00:00Z' },
    ];

    const summary = computeExpenseSummary({ logs, members, names, items });

    expect(summary.totalSpentPaise).toBe(60000);
    expect(summary.totalPurchases).toBe(3);
    expect(summary.pricedPurchases).toBe(2);
    expect(summary.perPersonSharePaise).toBe(20000);

    const byId = new Map(summary.members.map((m) => [m.id, m]));
    expect(byId.get('A').totalSpentPaise).toBe(30000);
    expect(byId.get('A').balancePaise).toBe(10000);
    expect(byId.get('B').totalSpentPaise).toBe(30000);
    expect(byId.get('B').balancePaise).toBe(10000);
    expect(byId.get('C').totalSpentPaise).toBe(0);
    expect(byId.get('C').balancePaise).toBe(-20000);
    expect(byId.get('C').purchases).toBe(1);

    // Settlements: C owes A 10000 and B 10000
    expect(summary.settlements).toHaveLength(2);
    const totalSettled = summary.settlements.reduce((acc, s) => acc + s.amountPaise, 0);
    expect(totalSettled).toBe(20000);
    expect(summary.settlements.every((s) => s.from.id === 'C')).toBe(true);

    // Product breakdown
    expect(summary.byItem).toHaveLength(2);
    expect(summary.byItem[0].totalSpentPaise).toBe(30000);
  });

  test('handles uneven integer paise division without losing a single paisa', () => {
    const logs = [
      { item: 'i1', boughtBy: 'A', pricePaise: 10000, quantity: 1, boughtAt: '2026-11-12T10:00:00Z' },
    ];
    const summary = computeExpenseSummary({ logs, members, names, items });
    const sumOfShares = summary.members.reduce((acc, m) => acc + m.fairSharePaise, 0);
    const sumOfBalances = summary.members.reduce((acc, m) => acc + m.balancePaise, 0);
    expect(sumOfShares).toBe(10000);
    expect(sumOfBalances).toBe(0);
  });

  test('computeSettlements returns empty array when everyone spent equally', () => {
    const balances = [
      { id: 'A', name: 'Nayan', balancePaise: 0 },
      { id: 'B', name: 'Anudeep', balancePaise: 0 },
    ];
    expect(computeSettlements(balances)).toEqual([]);
  });
});
