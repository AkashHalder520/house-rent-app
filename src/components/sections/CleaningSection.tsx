import type { MonthRecord } from '../../types';
import { NumberField } from '../ui/NumberField';
import { Card } from '../ui/Card';

interface Props {
  month: MonthRecord;
  update: (patch: Partial<MonthRecord>) => void;
}

export function CleaningSection({ month, update }: Props) {
  return (
    <Card title="Cleaning adjustments">
      <p className="hint">Suniti receives this amount from Sambhu. Akash is not affected.</p>
      <div className="grid">
        <div>
          <label className="check">
            <input
              type="checkbox"
              checked={month.roomCleaningEnabled}
              onChange={(e) => update({ roomCleaningEnabled: e.target.checked })}
            />
            Room cleaning
          </label>
          <NumberField
            label="Amount"
            suffix="₹"
            value={month.roomCleaningAmount}
            disabled={!month.roomCleaningEnabled}
            onChange={(v) => update({ roomCleaningAmount: v })}
          />
        </div>
        <div>
          <label className="check">
            <input
              type="checkbox"
              checked={month.bathroomCleaningEnabled}
              onChange={(e) => update({ bathroomCleaningEnabled: e.target.checked })}
            />
            Bathroom cleaning
          </label>
          <NumberField
            label="Amount"
            suffix="₹"
            value={month.bathroomCleaningAmount}
            disabled={!month.bathroomCleaningEnabled}
            onChange={(v) => update({ bathroomCleaningAmount: v })}
          />
        </div>
      </div>
    </Card>
  );
}
