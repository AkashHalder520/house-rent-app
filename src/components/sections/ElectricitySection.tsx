import type { MonthRecord, Settlement } from '../../types';
import { formatINR, formatUnits } from '../../lib/format';
import { Breakdown, Card } from '../ui/Card';
import { NumberField } from '../ui/NumberField';

interface Props {
  month: MonthRecord;
  update: (patch: Partial<MonthRecord>) => void;
  settlement: Settlement;
}

export function ElectricitySection({ month, update, settlement }: Props) {
  const { bill } = settlement;
  return (
    <Card title="Electricity bill (main meter)">
      <label className="check">
        <input type="checkbox" checked={month.billArrived} onChange={(e) => update({ billArrived: e.target.checked })} />
        Has the electricity bill arrived?
      </label>

      {!month.billArrived && (
        <p className="hint">The shared portion (Sambhu / Suniti) and profit are calculated once the bill arrives.</p>
      )}

      {month.billArrived && (
        <>
          <div className="grid">
            <NumberField label="Initial reading" value={month.initialReading} onChange={(v) => update({ initialReading: v })} />
            <NumberField label="Final reading" value={month.finalReading} onChange={(v) => update({ finalReading: v })} />
            <NumberField label="Company bill amount" suffix="₹" value={month.companyBillAmount} onChange={(v) => update({ companyBillAmount: v })} />
          </div>
          {bill && (
            <Breakdown
              rows={[
                ['Main meter units (final − initial)', formatUnits(bill.mainMeterUnits)],
                ['Tenant units (A + B + C)', formatUnits(bill.tenantUnits)],
                ['Shared units (main − tenants)', formatUnits(bill.remainingUnits)],
                ['Sambhu (shared ÷ 2)', formatUnits(bill.remainingUnits / 2)],
                ['Suniti (shared ÷ 2)', formatUnits(bill.remainingUnits / 2)],
                ['Actual rate (bill ÷ units)', `${formatINR(bill.actualUnitCost)}/unit`],
                ['Actual electricity bill', formatINR(month.companyBillAmount)],
                [`Tenants pay (${formatUnits(bill.tenantUnits)} × ${formatINR(month.internalRate)})`, formatINR(bill.tenantCollection)],
                [`Sambhu + Suniti pay (${formatUnits(bill.remainingUnits)} × ${formatINR(bill.actualUnitCost)} actual rate)`, formatINR(bill.sharedCollection)],
                ['Total collection', formatINR(bill.totalCollection)],
                ['Profit (collection − bill)', formatINR(bill.profit)],
                ['Profit per person (÷ 3)', formatINR(bill.profitPerPerson)],
              ]}
            />
          )}
        </>
      )}
    </Card>
  );
}
