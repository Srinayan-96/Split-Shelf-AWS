const Notification = require('../models/Notification');
const { resolveTurn } = require('./turn.service');
const { DAY_MS } = require('./prediction.service');

const same = (a, b) => String(a) === String(b);

const formatQty = (q) => String(Number(Number(q ?? 1).toFixed(3)));
const cleanUnit = (u) => (u ? String(u).trim().replace(/^\d+\s*/, '') || 'pcs' : 'pcs');
const formatInr = (paise) => `₹${(paise / 100).toFixed(2)}`;

// ---------- builders (pure: no DB, easy to test) ----------

// Someone tapped "running low".
//  - every household member is notified in their bell icon
//  - the person whose turn it is gets YOUR_TURN ("it's your turn to buy it")
//  - everyone else gets ITEM_LOW ("<Actor> marked <Item> as running low")
function buildItemLowNotifications({ item, memberIds, actorId, actorName }) {
  const turnId = resolveTurn(item.nextTurn, item.lastBoughtBy, memberIds);
  const stamp = item.lowMarkedAt.getTime(); // identifies THIS low episode

  return memberIds.map((userId) => {
    const isTurn = turnId && same(userId, turnId);
    const type = isTurn ? 'YOUR_TURN' : 'ITEM_LOW';
    const unitsText = item.lowUnitsLeft != null ? ` (${formatQty(item.lowUnitsLeft)} ${cleanUnit(item.unit)} left)` : '';
    return {
      user: userId,
      household: item.household,
      item: item._id,
      type,
      message: isTurn
        ? `${item.name} is running low${unitsText} (${actorName} marked it) — it's your turn to buy it`
        : `${actorName} marked ${item.name} as running low${unitsText}`,
      dedupeKey: `${type}:low:${item._id}:${stamp}`,
    };
  });
}

// Someone logged a purchase ("I bought this").
//  - notifies all household members so everyone sees who bought what in their bell icon
function buildItemBoughtNotifications({ item, log, memberIds, actorName }) {
  const qtyText = `${formatQty(log.quantity)} ${cleanUnit(item.unit)}`;
  const priceText = log.pricePaise != null ? ` for ${formatInr(log.pricePaise)}` : '';
  const message = `${actorName} bought ${item.name} (${qtyText}${priceText})`;

  return memberIds.map((userId) => ({
    user: userId,
    household: item.household,
    item: item._id,
    type: 'ITEM_BOUGHT',
    message,
    dedupeKey: `ITEM_BOUGHT:${item._id}:${log._id}`,
  }));
}

function describeTiming(predictedRunOutAt, now) {
  const days = Math.ceil((predictedRunOutAt.getTime() - now.getTime()) / DAY_MS);
  if (days <= 0) return 'is probably running out today';
  if (days === 1) return 'is predicted to run out tomorrow';
  return `is predicted to run out in about ${days} days`;
}

// The daily job found an item that will run out soon.
// Predictions are automatic and can be wrong, so we do NOT ping the whole house:
// only the person whose turn it is. (If nobody's turn can be worked out, tell everyone.)
function buildRunOutSoonNotifications({ item, memberIds, now = new Date() }) {
  const turnId = resolveTurn(item.nextTurn, item.lastBoughtBy, memberIds);
  const when = describeTiming(item.predictedRunOutAt, now);
  // One alert per buying cycle: the key contains the last purchase time, which
  // stays the same all cycle, so running the job every day never repeats it.
  const cycle = item.lastBoughtAt ? new Date(item.lastBoughtAt).getTime() : 0;

  if (turnId) {
    return [
      {
        user: turnId,
        household: item.household,
        item: item._id,
        type: 'YOUR_TURN',
        message: `${item.name} ${when}. It's your turn to buy it.`,
        dedupeKey: `YOUR_TURN:soon:${item._id}:${cycle}`,
      },
    ];
  }
  return memberIds.map((userId) => ({
    user: userId,
    household: item.household,
    item: item._id,
    type: 'RUN_OUT_SOON',
    message: `${item.name} ${when}.`,
    dedupeKey: `RUN_OUT_SOON:soon:${item._id}:${cycle}`,
  }));
}

// ---------- inserting ----------

// Bulk insert that silently skips duplicates. Duplicates are not errors here:
// they mean "this person was already told about this exact event".
async function insertNotifications(docs) {
  if (docs.length === 0) return 0;
  try {
    const inserted = await Notification.insertMany(docs, { ordered: false });
    return inserted.length;
  } catch (err) {
    // ordered:false = keep going after a failure. If EVERY failure was a
    // duplicate-key error, the rest were inserted fine and we're done.
    const writeErrors = err.writeErrors || [];
    const onlyDuplicates = writeErrors.length > 0 && writeErrors.every((e) => e.code === 11000);
    if (!onlyDuplicates) throw err;
    return docs.length - writeErrors.length;
  }
}

async function notifyItemLow({ household, item, actorId, actorName }) {
  const memberIds = household.members.map((m) => m.user);
  return insertNotifications(buildItemLowNotifications({ item, memberIds, actorId, actorName }));
}

async function notifyItemBought({ household, item, log, actorName }) {
  const memberIds = household.members.map((m) => m.user);
  return insertNotifications(buildItemBoughtNotifications({ item, log, memberIds, actorName }));
}

module.exports = {
  buildItemLowNotifications,
  buildItemBoughtNotifications,
  buildRunOutSoonNotifications,
  insertNotifications,
  notifyItemLow,
  notifyItemBought,
};
