import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import MainHeader from '../components/MainHeader';
import PersonName from '../components/PersonName';
import { useAuth } from '../hooks/useAuth';
import { useHousehold } from '../hooks/useHousehold';
import { useItems } from '../hooks/useItems';
import * as historyApi from '../api/history';
import { parseApiError } from '../api/client';
import { formatMoney, formatQty } from '../utils/format';
import { cleanUnit } from '../utils/units';

const PERIODS = [
  { id: 'all', label: 'All time' },
  { id: 'month', label: 'This month' },
  { id: 'year', label: 'Last 12 months' },
];

export default function Expenses() {
  const { user } = useAuth();
  const { household } = useHousehold();
  const { items, addItem } = useItems(household.id);

  const [period, setPeriod] = useState('all');
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setError(null);
    historyApi
      .expenses(household.id, { period })
      .then((res) => {
        if (cancelled) return;
        setData(res);
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(parseApiError(err).message);
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [household.id, period]);

  const myStats = useMemo(() => {
    if (!data?.members) return null;
    return data.members.find((m) => String(m.id) === String(user.id)) || null;
  }, [data, user.id]);

  const myBalance = myStats?.balancePaise ?? 0;

  return (
    <div className="app-shell-layout">
      <Sidebar
        itemsCount={items.length}
        onAddItem={addItem}
        isDrawerOpen={drawerOpen}
        onCloseDrawer={() => setDrawerOpen(false)}
      />

      <main className="main-content-area">
        <MainHeader
          title="Expenses"
          subtitle="See how much each roommate spent, fair share per person, and who owes whom."
          onOpenMenu={() => setDrawerOpen(true)}
        />

        <div className="shelf-tabs-strip">
          <h2 className="shelf-strip-title">Expense breakdown</h2>
          <div className="strip-tab-group" role="tablist" aria-label="Expense time period">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                role="tab"
                aria-selected={period === p.id}
                className={`strip-tab-btn ${period === p.id ? 'active' : ''}`}
                onClick={() => setPeriod(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {status === 'loading' && (
          <div className="stats-row" aria-busy="true">
            <div className="stat-card history-card-skeleton"><span className="muted">Loading expenses…</span></div>
            <div className="stat-card history-card-skeleton"><span className="muted">Loading…</span></div>
            <div className="stat-card history-card-skeleton"><span className="muted">Loading…</span></div>
            <div className="stat-card history-card-skeleton"><span className="muted">Loading…</span></div>
          </div>
        )}

        {error && <div className="alert" role="alert">{error}</div>}

        {status === 'ready' && data && (
          <div className="expenses-container">
            {/* Top KPI Cards */}
            <section className="stats-row" aria-label="Expense summary metrics">
              <article className="stat-card">
                <span className="stat-label">Household spend</span>
                <strong className="stat-value">{formatMoney(data.totalSpentPaise)}</strong>
                <span className="muted small">
                  {data.pricedPurchases} of {data.totalPurchases} buy{data.totalPurchases === 1 ? '' : 's'} priced
                </span>
              </article>

              <article className="stat-card">
                <span className="stat-label">Fair share / person</span>
                <strong className="stat-value">{formatMoney(data.perPersonSharePaise)}</strong>
                <span className="muted small">
                  Split across {data.activeMemberCount} member{data.activeMemberCount === 1 ? '' : 's'}
                </span>
              </article>

              <article className="stat-card">
                <span className="stat-label">Your spend</span>
                <strong className="stat-value">{formatMoney(myStats?.totalSpentPaise ?? 0)}</strong>
                <span className="muted small">
                  {myStats?.purchases ?? 0} buy{(myStats?.purchases ?? 0) === 1 ? '' : 's'} ({myStats?.shareOfTotalPct ?? 0}% of total)
                </span>
              </article>

              <article className="stat-card">
                <span className="stat-label">Your balance</span>
                <strong
                  className={`stat-value ${
                    myBalance > 0 ? 'expense-positive' : myBalance < 0 ? 'expense-negative' : ''
                  }`}
                >
                  {myBalance > 0
                    ? `+${formatMoney(myBalance)}`
                    : myBalance < 0
                    ? `-${formatMoney(Math.abs(myBalance))}`
                    : formatMoney(0)}
                </strong>
                <span className="muted small">
                  {myBalance > 0 ? 'You are owed' : myBalance < 0 ? 'You owe' : 'All settled up'}
                </span>
              </article>
            </section>

            {/* Member Expense Breakdown */}
            <section className="expenses-section" aria-label="Spending by roommate">
              <div className="expenses-section-header">
                <h3>Spending by roommate</h3>
                <span className="muted small">Tap a person to inspect every purchase</span>
              </div>

              <div className="expense-members-grid">
                {data.members.map((m) => {
                  const isMe = String(m.id) === String(user.id);
                  return (
                    <Link
                      key={m.id}
                      to={`/history/people/${m.id}`}
                      className="expense-member-card"
                    >
                      <div className="expense-member-top">
                        <PersonName
                          id={m.id}
                          name={m.name}
                          suffix={isMe ? ' (you)' : m.isFormer ? ' (former)' : ''}
                        />
                        <strong className="expense-member-amount">
                          {formatMoney(m.totalSpentPaise)}
                        </strong>
                      </div>

                      <div className="expense-progress-track" aria-hidden="true">
                        <div
                          className="expense-progress-fill"
                          style={{ width: `${Math.min(100, m.shareOfTotalPct)}%` }}
                        />
                      </div>

                      <div className="expense-member-meta">
                        <span className="muted small">
                          {m.purchases} buy{m.purchases === 1 ? '' : 's'} · {m.shareOfTotalPct}%
                        </span>

                        {!m.isFormer && (
                          <span
                            className={`expense-balance-pill ${
                              m.balancePaise > 0
                                ? 'is-owed'
                                : m.balancePaise < 0
                                ? 'is-owing'
                                : 'is-settled'
                            }`}
                          >
                            {m.balancePaise > 0
                              ? `Owed +${formatMoney(m.balancePaise)}`
                              : m.balancePaise < 0
                              ? `Owes ${formatMoney(Math.abs(m.balancePaise))}`
                              : 'Settled'}
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* Settlements + Product Spend */}
            <div className="expenses-two-col">
              {/* Who owes whom */}
              <section className="panel expense-detail-panel" aria-label="Suggested settlements">
                <div className="expenses-section-header">
                  <h3>Who owes whom</h3>
                  <span className="muted small">Equal split across active members</span>
                </div>

                {data.settlements.length === 0 ? (
                  <div className="dashed-empty-note">
                    {data.totalSpentPaise === 0
                      ? 'No priced purchases recorded for this period yet.'
                      : 'Everyone is completely settled up!'}
                  </div>
                ) : (
                  <ul className="settlement-list">
                    {data.settlements.map((s, idx) => {
                      const involvesMe =
                        String(s.from.id) === String(user.id) ||
                        String(s.to.id) === String(user.id);
                      return (
                        <li
                          key={`${s.from.id}-${s.to.id}-${idx}`}
                          className={`settlement-row ${involvesMe ? 'settlement-mine' : ''}`}
                        >
                          <div className="settlement-parties">
                            <PersonName
                              id={s.from.id}
                              name={String(s.from.id) === String(user.id) ? 'You' : s.from.name}
                            />
                            <span className="muted settlement-arrow" aria-hidden="true">→</span>
                            <PersonName
                              id={s.to.id}
                              name={String(s.to.id) === String(user.id) ? 'You' : s.to.name}
                            />
                          </div>
                          <strong className="settlement-amount">
                            {formatMoney(s.amountPaise)}
                          </strong>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* Spending by product */}
              <section className="panel expense-detail-panel" aria-label="Spending by product">
                <div className="expenses-section-header">
                  <h3>Spending by product</h3>
                  <span className="muted small">{data.byItem.length} item{data.byItem.length === 1 ? '' : 's'}</span>
                </div>

                {data.byItem.length === 0 ? (
                  <div className="dashed-empty-note">
                    No purchases logged for this period yet.
                  </div>
                ) : (
                  <ul className="product-spend-list">
                    {data.byItem.map((entry) => (
                      <li key={entry.item.id} className="product-spend-row">
                        <div className="product-spend-top">
                          <div>
                            <strong>{entry.item.name}</strong>
                            <span className="muted small" style={{ marginLeft: '8px' }}>
                              {formatQty(entry.totalQuantity)} {cleanUnit(entry.item.unit)} · {entry.purchases} buy{entry.purchases === 1 ? '' : 's'}
                            </span>
                          </div>
                          <strong>{formatMoney(entry.totalSpentPaise)}</strong>
                        </div>
                        <div className="expense-progress-track" aria-hidden="true">
                          <div
                            className="expense-progress-fill"
                            style={{ width: `${Math.min(100, entry.shareOfTotalPct)}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
