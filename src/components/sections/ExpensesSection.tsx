import { useState } from 'react';
import { PEOPLE, PERSON_NAMES, TENANTS, tenantLabel, type Expense, type MonthRecord, type Person } from '../../types';
import { formatINR } from '../../lib/format';
import { Card } from '../ui/Card';
import { NumberField } from '../ui/NumberField';

interface Props {
  month: MonthRecord;
  update: (patch: Partial<MonthRecord>) => void;
}

const today = () => new Date().toISOString().slice(0, 10);
const emptyDraft = (): Omit<Expense, 'id'> => ({ name: '', amount: 0, date: today(), paidBy: 'akash', tenants: [], sharedBy: [...PEOPLE], included: true });

const sharedByText = (e: Expense) => [...e.sharedBy.map((p) => PERSON_NAMES[p]), ...e.tenants.map(tenantLabel)].join(', ');

/** Add or remove an item, keeping the original order. */
const toggle = <T,>(all: T[], picked: T[], item: T, on: boolean): T[] => all.filter((x) => (x === item ? on : picked.includes(x)));

export function ExpensesSection({ month, update }: Props) {
  const [draft, setDraft] = useState(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const save = () => {
    if (!draft.name.trim()) return setError('Enter an expense name.');
    if (!(draft.amount > 0)) return setError('Amount must be greater than 0.');
    if (draft.tenants.length + draft.sharedBy.length === 0) return setError('Tick at least one person who shares it.');
    const expense: Expense = { ...draft, name: draft.name.trim(), id: editingId ?? crypto.randomUUID() };
    update({
      expenses: editingId
        ? month.expenses.map((e) => (e.id === editingId ? expense : e))
        : [...month.expenses, expense],
    });
    setDraft(emptyDraft());
    setEditingId(null);
    setError('');
  };

  const edit = (e: Expense) => {
    setDraft({ name: e.name, amount: e.amount, date: e.date, paidBy: e.paidBy, tenants: e.tenants, sharedBy: e.sharedBy, included: e.included });
    setEditingId(e.id);
    setError('');
  };

  const remove = (e: Expense) => {
    if (!confirm(`Delete "${e.name}" (${formatINR(e.amount)})?`)) return;
    update({ expenses: month.expenses.filter((x) => x.id !== e.id) });
    if (editingId === e.id) {
      setDraft(emptyDraft());
      setEditingId(null);
    }
  };

  const setIncluded = (e: Expense, included: boolean) =>
    update({ expenses: month.expenses.map((x) => (x.id === e.id ? { ...x, included } : x)) });

  const total = month.expenses.filter((e) => e.included).reduce((sum, e) => sum + e.amount, 0);

  return (
    <Card title="Additional expenses">
      <p className="hint">
        Tick everyone who shares an expense; it is split equally among them. Whoever paid gets the full amount credited back.
        Untick an expense in the list to leave it out of the calculation without deleting it.
      </p>
      {month.expenses.length > 0 && (
        <ul className="expenses">
          {month.expenses.map((e) => (
            <li key={e.id} className={e.included ? undefined : 'excluded'}>
              <input
                type="checkbox"
                className="include"
                checked={e.included}
                onChange={(ev) => setIncluded(e, ev.target.checked)}
                aria-label={`Include ${e.name} in the calculation`}
              />
              <div>
                <strong>{e.name}</strong>
                <small>
                  {e.date} · paid by {PERSON_NAMES[e.paidBy]} · shared by {sharedByText(e)} (÷ {e.tenants.length + e.sharedBy.length})
                </small>
              </div>
              <span className="amount">{formatINR(e.amount)}</span>
              <button type="button" className="link" onClick={() => edit(e)}>Edit</button>
              <button type="button" className="link danger" onClick={() => remove(e)}>Delete</button>
            </li>
          ))}
          <li className="total">
            <strong>Total (ticked)</strong>
            <span className="amount">{formatINR(total)}</span>
          </li>
        </ul>
      )}
      <div className="grid">
        <label className="field">
          <span>Expense name</span>
          <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. New meter" />
        </label>
        <NumberField label="Amount" suffix="₹" value={draft.amount} onChange={(v) => setDraft({ ...draft, amount: v })} />
        <label className="field">
          <span>Date</span>
          <input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
        </label>
        <label className="field">
          <span>Paid by</span>
          <select value={draft.paidBy} onChange={(e) => setDraft({ ...draft, paidBy: e.target.value as Person })}>
            {PEOPLE.map((p) => (
              <option key={p} value={p}>{PERSON_NAMES[p]}</option>
            ))}
          </select>
        </label>
      </div>
      <fieldset className="checks">
        <legend>Shared by</legend>
        {PEOPLE.map((p) => (
          <label key={p} className="check">
            <input
              type="checkbox"
              checked={draft.sharedBy.includes(p)}
              onChange={(e) => setDraft({ ...draft, sharedBy: toggle(PEOPLE, draft.sharedBy, p, e.target.checked) })}
            />
            {PERSON_NAMES[p]}
          </label>
        ))}
      </fieldset>
      <fieldset className="checks">
        <legend>Shared by tenants</legend>
        {TENANTS.map((k) => (
          <label key={k} className="check">
            <input
              type="checkbox"
              checked={draft.tenants.includes(k)}
              onChange={(e) => setDraft({ ...draft, tenants: toggle(TENANTS, draft.tenants, k, e.target.checked) })}
            />
            {tenantLabel(k)}
          </label>
        ))}
      </fieldset>
      {error &&<p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button type="button" onClick={save}>{editingId ? 'Save changes' : 'Add expense'}</button>
        {editingId && (
          <button type="button" className="secondary" onClick={() => { setDraft(emptyDraft()); setEditingId(null); setError(''); }}>
            Cancel
          </button>
        )}
      </div>
    </Card>
  );
}
