const RestockLog = require('../models/RestockLog');
const Item = require('../models/Item');
const ApiError = require('../utils/ApiError');
const { loadContext } = require('./item.service');

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;
const PERSON_MAX_LOGS = 500; // one person's detail page never loads more than this

const encodeCursor = (log) => `${log.boughtAt.getTime()}_${log._id}`;

async function itemsById(itemIds) {
  const items = await Item.find({ _id: { $in: itemIds } }).select('name unit').lean();
  return new Map(items.map((i) => [String(i._id), i]));
}

function toPurchase(log, names, items) {
  const item = items.get(String(log.item));
  if (!item) return null;
  return {
    id: log._id,
    item: { id: item._id, name: item.name, unit: item.unit },
    boughtBy: { id: log.boughtBy, name: names.get(String(log.boughtBy)) || 'Former member' },
    boughtAt: log.boughtAt,
    quantity: log.quantity ?? 1,        // purchases made before quantities existed
    pricePaise: log.pricePaise ?? null,
    note: log.note || null,
  };
}

// ---------- FEED: every purchase in the household, newest first ----------
async function getFeed(household, { limit, before }) {
  const filter = { household: household._id };
  if (before) {
    // "Older than the last row I have." The id breaks ties between purchases
    // with the same time, so paging never skips or repeats a row.
    filter.$or = [
      { boughtAt: { $lt: before.at } },
      { boughtAt: before.at, _id: { $lt: before.id } },
    ];
  }

  const logs = await RestockLog.find(filter)
    .sort({ boughtAt: -1, _id: -1 })
    .limit(limit + 1) // one extra row just to learn whether another page exists
    .lean();

  const hasMore = logs.length > limit;
  const page = logs.slice(0, limit);

  const [ctx, items] = await Promise.all([
    loadContext(household),
    itemsById(page.map((l) => l.item)),
  ]);

  return {
    purchases: page.map((l) => toPurchase(l, ctx.names, items)).filter(Boolean),
    nextCursor: hasMore ? encodeCursor(page[page.length - 1]) : null,
  };
}

// ---------- PEOPLE: how many purchases & expenses each person made (last 12 months) ----------
async function getPeople(household) {
  const since = new Date(Date.now() - YEAR_MS);

  const [rows, ctx] = await Promise.all([
    RestockLog.aggregate([
      { $match: { household: household._id, boughtAt: { $gte: since } } },
      {
        $group: {
          _id: '$boughtBy',
          purchases: { $sum: 1 },
          totalSpentPaise: { $sum: { $ifNull: ['$pricePaise', 0] } },
          pricedPurchases: { $sum: { $cond: [{ $ne: ['$pricePaise', null] }, 1, 0] } },
          lastBoughtAt: { $max: '$boughtAt' },
        },
      },
    ]),
    loadContext(household),
  ]);

  const stats = new Map(rows.map((r) => [String(r._id), r]));
  const person = (id, name) => ({
    id,
    name,
    purchases: stats.get(String(id))?.purchases ?? 0,
    totalSpentPaise: stats.get(String(id))?.totalSpentPaise ?? 0,
    pricedPurchases: stats.get(String(id))?.pricedPurchases ?? 0,
    lastBoughtAt: stats.get(String(id))?.lastBoughtAt ?? null,
  });

  // Current members first (even with 0 purchases), then anyone who left but bought something.
  const people = household.members.map((m) => person(m.user, ctx.names.get(String(m.user)) || 'Member'));
  const memberIds = new Set(household.members.map((m) => String(m.user)));
  rows.forEach((r) => {
    if (!memberIds.has(String(r._id))) people.push(person(r._id, 'Former member'));
  });

  return people.sort(
    (a, b) =>
      b.totalSpentPaise - a.totalSpentPaise ||
      b.purchases - a.purchases ||
      a.name.localeCompare(b.name)
  );
}

// ---------- ONE PERSON: what they bought, grouped by item ----------
async function getPerson(household, userId) {
  const since = new Date(Date.now() - YEAR_MS);

  const [logs, ctx] = await Promise.all([
    RestockLog.find({ household: household._id, boughtBy: userId, boughtAt: { $gte: since } })
      .sort({ boughtAt: -1, _id: -1 })
      .limit(PERSON_MAX_LOGS)
      .lean(),
    loadContext(household),
  ]);

  const isMember = ctx.names.has(String(userId));
  if (!isMember && logs.length === 0) throw ApiError.notFound('Person not found');

  const items = await itemsById([...new Set(logs.map((l) => String(l.item)))]);

  // Group the (already newest-first) purchases by item.
  const groups = new Map();
  let totalSpentPaise = 0;
  let pricedPurchases = 0;

  logs.forEach((log) => {
    const key = String(log.item);
    const item = items.get(key);
    if (!item) return; // Skip purchases of deleted items
    if (log.pricePaise != null) {
      totalSpentPaise += log.pricePaise;
      pricedPurchases += 1;
    }
    if (!groups.has(key)) {
      groups.set(key, {
        item: { id: item._id, name: item.name, unit: item.unit },
        totalSpentPaise: 0,
        pricedPurchases: 0,
        totalQuantity: 0,
        purchases: [],
      });
    }
    const group = groups.get(key);
    group.totalQuantity = Math.round((group.totalQuantity + (log.quantity ?? 1)) * 1000) / 1000;
    if (log.pricePaise != null) {
      group.totalSpentPaise += log.pricePaise;
      group.pricedPurchases += 1;
    }
    group.purchases.push({
      id: log._id,
      boughtAt: log.boughtAt,
      quantity: log.quantity ?? 1,
      pricePaise: log.pricePaise ?? null,
      note: log.note || null,
    });
  });

  const byItem = [...groups.values()]
    .map((g) => ({ ...g, times: g.purchases.length }))
    .sort((a, b) => b.totalSpentPaise - a.totalSpentPaise || b.times - a.times || a.item.name.localeCompare(b.item.name));

  return {
    person: { id: userId, name: ctx.names.get(String(userId)) || 'Former member' },
    purchaseCount: logs.length,
    totalSpentPaise,
    pricedPurchases,
    truncated: logs.length === PERSON_MAX_LOGS, // true = there are older ones not shown
    byItem,
  };
}

// ---------- EXPENSES SUMMARY & FAIR SPLIT (pure helper + DB query) ----------
function computeSettlements(memberBalances) {
  const debtors = memberBalances
    .filter((m) => m.balancePaise < 0)
    .map((m) => ({ id: m.id, name: m.name, remaining: -m.balancePaise }))
    .sort((a, b) => b.remaining - a.remaining);

  const creditors = memberBalances
    .filter((m) => m.balancePaise > 0)
    .map((m) => ({ id: m.id, name: m.name, remaining: m.balancePaise }))
    .sort((a, b) => b.remaining - a.remaining);

  const settlements = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transfer = Math.min(debtor.remaining, creditor.remaining);

    if (transfer > 0) {
      settlements.push({
        from: { id: debtor.id, name: debtor.name },
        to: { id: creditor.id, name: creditor.name },
        amountPaise: transfer,
      });
    }

    debtor.remaining -= transfer;
    creditor.remaining -= transfer;
    if (debtor.remaining === 0) i += 1;
    if (creditor.remaining === 0) j += 1;
  }

  return settlements;
}

function computeExpenseSummary({ logs, members, names, items }) {
  const activeMemberIds = new Set(members.map((m) => String(m.user)));
  const memberMap = new Map();

  members.forEach((m) => {
    const id = String(m.user);
    memberMap.set(id, {
      id: m.user,
      name: names.get(id) || 'Member',
      role: m.role,
      isFormer: false,
      purchases: 0,
      pricedPurchases: 0,
      totalSpentPaise: 0,
      lastBoughtAt: null,
    });
  });

  const itemMap = new Map();
  let totalSpentPaise = 0;
  let totalPurchases = 0;
  let pricedPurchases = 0;
  let activeSpentPaise = 0;

  logs.forEach((log) => {
    const itemId = String(log.item);
    const item = items.get(itemId);
    if (!item) return; // skip logs whose item was deleted

    const buyerId = String(log.boughtBy);
    const price = log.pricePaise ?? 0;
    const hasPrice = log.pricePaise != null;
    const qty = log.quantity ?? 1;

    totalPurchases += 1;
    if (hasPrice) {
      totalSpentPaise += price;
      pricedPurchases += 1;
      if (activeMemberIds.has(buyerId)) {
        activeSpentPaise += price;
      }
    }

    if (!memberMap.has(buyerId)) {
      memberMap.set(buyerId, {
        id: log.boughtBy,
        name: names.get(buyerId) || 'Former member',
        role: 'former',
        isFormer: true,
        purchases: 0,
        pricedPurchases: 0,
        totalSpentPaise: 0,
        lastBoughtAt: null,
      });
    }
    const person = memberMap.get(buyerId);
    person.purchases += 1;
    if (hasPrice) {
      person.totalSpentPaise += price;
      person.pricedPurchases += 1;
    }
    if (!person.lastBoughtAt || new Date(log.boughtAt) > new Date(person.lastBoughtAt)) {
      person.lastBoughtAt = log.boughtAt;
    }

    if (!itemMap.has(itemId)) {
      itemMap.set(itemId, {
        item: { id: item._id, name: item.name, unit: item.unit },
        purchases: 0,
        pricedPurchases: 0,
        totalQuantity: 0,
        totalSpentPaise: 0,
      });
    }
    const itemEntry = itemMap.get(itemId);
    itemEntry.purchases += 1;
    itemEntry.totalQuantity = Math.round((itemEntry.totalQuantity + qty) * 1000) / 1000;
    if (hasPrice) {
      itemEntry.totalSpentPaise += price;
      itemEntry.pricedPurchases += 1;
    }
  });

  const activeCount = Math.max(1, members.length);
  const baseShare = Math.floor(activeSpentPaise / activeCount);
  const remainder = activeSpentPaise % activeCount;
  const perPersonSharePaise = Math.round(activeSpentPaise / activeCount);

  // Assign exact integer shares across active members (sorted stably by spend desc so remainder is deterministic)
  const activeList = [...memberMap.values()]
    .filter((m) => !m.isFormer)
    .sort((a, b) => b.totalSpentPaise - a.totalSpentPaise || a.name.localeCompare(b.name));

  activeList.forEach((m, idx) => {
    m.fairSharePaise = baseShare + (idx < remainder ? 1 : 0);
    m.balancePaise = m.totalSpentPaise - m.fairSharePaise;
    m.shareOfTotalPct = totalSpentPaise > 0
      ? Math.round((m.totalSpentPaise / totalSpentPaise) * 1000) / 10
      : 0;
  });

  const formerList = [...memberMap.values()]
    .filter((m) => m.isFormer)
    .map((m) => ({
      ...m,
      fairSharePaise: 0,
      balancePaise: 0,
      shareOfTotalPct: totalSpentPaise > 0
        ? Math.round((m.totalSpentPaise / totalSpentPaise) * 1000) / 10
        : 0,
    }))
    .sort((a, b) => b.totalSpentPaise - a.totalSpentPaise || a.name.localeCompare(b.name));

  const settlements = computeSettlements(activeList);

  const byItem = [...itemMap.values()]
    .map((entry) => ({
      ...entry,
      shareOfTotalPct: totalSpentPaise > 0
        ? Math.round((entry.totalSpentPaise / totalSpentPaise) * 1000) / 10
        : 0,
    }))
    .sort((a, b) => b.totalSpentPaise - a.totalSpentPaise || b.purchases - a.purchases || a.item.name.localeCompare(b.item.name));

  return {
    totalSpentPaise,
    activeSpentPaise,
    totalPurchases,
    pricedPurchases,
    activeMemberCount: members.length,
    perPersonSharePaise,
    members: [...activeList, ...formerList],
    settlements,
    byItem,
  };
}

function periodStartDate(period, now = new Date()) {
  if (period === 'month') {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
  if (period === 'year') {
    return new Date(now.getTime() - YEAR_MS);
  }
  return null;
}

async function getExpenses(household, { period = 'all' } = {}) {
  const since = periodStartDate(period);
  const filter = { household: household._id };
  if (since) filter.boughtAt = { $gte: since };

  const [logs, ctx] = await Promise.all([
    RestockLog.find(filter).sort({ boughtAt: -1, _id: -1 }).lean(),
    loadContext(household),
  ]);

  const items = await itemsById([...new Set(logs.map((l) => String(l.item)))]);
  const summary = computeExpenseSummary({
    logs,
    members: household.members,
    names: ctx.names,
    items,
  });

  return { period, ...summary };
}

module.exports = {
  getFeed,
  getPeople,
  getPerson,
  getExpenses,
  computeExpenseSummary,
  computeSettlements,
};
