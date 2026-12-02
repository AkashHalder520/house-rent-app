import type { MonthRecord } from '../../types';
import { formatMonth } from '../../lib/format';

interface Props {
  months: MonthRecord[];
  currentId: string;
  onSelect: (id: string) => void; // opens the month, creating it if new
  onDelete: (id: string) => void;
}

/** Saved months plus the last 12 and next month, newest first. */
function monthOptions(saved: string[]): string[] {
  const now = new Date();
  const recent = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + 1 - i, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  return [...new Set([...saved, ...recent])].sort((a, b) => b.localeCompare(a));
}

export function MonthBar({ months, currentId, onSelect, onDelete }: Props) {
  const saved = months.map((m) => m.id);
  return (
    <div className="month-bar">
      <label className="field">
        <span>Month of</span>
        <select value={currentId} onChange={(e) => onSelect(e.target.value)}>
          {monthOptions(saved).map((id) => (
            <option key={id} value={id}>
              {formatMonth(id)}{saved.includes(id) ? ' ✓' : ''}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="secondary danger"
        disabled={months.length < 2}
        onClick={() => confirm(`Delete all data for ${formatMonth(currentId)}? This cannot be undone.`) && onDelete(currentId)}
      >
        Delete month
      </button>
    </div>
  );
}
