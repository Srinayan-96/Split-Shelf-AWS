const {
  buildItemLowNotifications,
  buildItemBoughtNotifications,
} = require('../../src/services/notifier.service');

describe('buildItemLowNotifications', () => {
  test('notifies all household members including the actor, assigning YOUR_TURN to nextTurn', () => {
    const item = {
      _id: 'item1',
      household: 'hh1',
      name: 'Dish soap',
      unit: 'pcs',
      lowUnitsLeft: 1,
      nextTurn: 'B',
      lastBoughtBy: 'A',
      lowMarkedAt: new Date('2026-12-01T10:00:00Z'),
    };

    const docs = buildItemLowNotifications({
      item,
      memberIds: ['A', 'B', 'C'],
      actorId: 'C',
      actorName: 'Chiru',
    });

    expect(docs).toHaveLength(3);
    const byUser = new Map(docs.map((d) => [d.user, d]));

    expect(byUser.get('B').type).toBe('YOUR_TURN');
    expect(byUser.get('B').message).toMatch(/Dish soap is running low.*your turn to buy it/);

    expect(byUser.get('A').type).toBe('ITEM_LOW');
    expect(byUser.get('A').message).toBe('Chiru marked Dish soap as running low (1 pcs left)');

    expect(byUser.get('C').type).toBe('ITEM_LOW');
    expect(byUser.get('C').message).toBe('Chiru marked Dish soap as running low (1 pcs left)');
  });
});

describe('buildItemBoughtNotifications', () => {
  test('notifies all members with buyer name, item name, quantity, and formatted INR price', () => {
    const item = {
      _id: 'item1',
      household: 'hh1',
      name: 'Body soap',
      unit: 'litres',
    };
    const log = {
      _id: 'log99',
      quantity: 5,
      pricePaise: 12050,
    };

    const docs = buildItemBoughtNotifications({
      item,
      log,
      memberIds: ['A', 'B', 'C'],
      actorName: 'Anudeep',
    });

    expect(docs).toHaveLength(3);
    docs.forEach((doc) => {
      expect(doc.type).toBe('ITEM_BOUGHT');
      expect(doc.message).toBe('Anudeep bought Body soap (5 litres for ₹120.50)');
      expect(doc.dedupeKey).toBe('ITEM_BOUGHT:item1:log99');
    });
  });

  test('omits price suffix when purchase has no price', () => {
    const docs = buildItemBoughtNotifications({
      item: { _id: 'i2', household: 'hh1', name: 'Chips', unit: '20 pcs' },
      log: { _id: 'l2', quantity: 2, pricePaise: null },
      memberIds: ['A', 'B'],
      actorName: 'Nayan',
    });

    expect(docs).toHaveLength(2);
    expect(docs[0].message).toBe('Nayan bought Chips (2 pcs)');
  });
});
