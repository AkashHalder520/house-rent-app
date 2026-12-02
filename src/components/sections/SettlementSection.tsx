import { PEOPLE, PERSON_NAMES, tenantLabel, type MonthRecord, type PerPerson, type Person, type Settlement } from '../../types';
import { sumPeople } from '../../lib/calculations';
import { formatINR, formatMonth, formatSigned, formatUnits } from '../../lib/format';
import { householdMessage, tenantMessage } from '../../lib/messages';
import { Card } from '../ui/Card';
import { CopyMessage } from '../ui/CopyMessage';

interface Props {
  month: MonthRecord;
  settlement: Settlement;
}

/** Tenant bills (with copyable messages) and the household settlement, together in one place. */
export function SettlementSection({ month, settlement }: Props) {
  const { tenantBills, household: h, bill } = settlement;
  const pending = bill ? '' : ' (bill pending)';
  const rows: [string, PerPerson, (v: number) => string][] = [
    ['House rent received (A + B + C ÷ 3)', h.rentIncome, formatSigned],
    [`Shared electricity units${pending}`, h.sharedUnits, formatUnits],
    [`Shared electricity (× ${bill ? formatINR(bill.actualUnitCost) : ''} actual rate)${pending}`, h.sharedElectricity, formatSigned],
    [`Electricity profit share${pending}`, h.profitShare, formatSigned],
    ['Cleaning adjustment', h.cleaning, formatSigned],
    ['Additional expenses (your share)', h.expenseShare, formatSigned],
    ['Expenses paid (credited)', h.expensePaidCredit, formatSigned],
  ];

  const status = (p: Person) => {
    const amount = Math.round(h.final[p] * 100) / 100;
    if (amount > 0) return <span className="receive">Receivable {formatINR(amount)}</span>;
    if (amount < 0) return <span className="pay">Payable {formatINR(-amount)}</span>;
    return <span className="muted">Settled</span>;
  };

  const tenantTotal = tenantBills.reduce((sum, t) => sum + t.total, 0);

  return (
    <Card title={`Final settlement – ${formatMonth(month.id)}`}>
      <h3>Tenants</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Tenant</th><th>Rent</th><th>Units</th><th>Electricity</th><th>Expenses</th><th>Total payable</th>
            </tr>
          </thead>
          <tbody>
            {tenantBills.map((t) => (
              <tr key={t.key}>
                <td>{tenantLabel(t.key)}</td>
                <td>{formatINR(t.rent)}</td>
                <td>{formatUnits(t.units)}</td>
                <td>{formatINR(t.electricity)}</td>
                <td>{formatINR(t.expenseTotal)}</td>
                <td className="pay">{formatINR(t.total)}</td>
              </tr>
            ))}
            <tr className="final">
              <td colSpan={5}>Collect from tenants</td>
              <td>{formatINR(tenantTotal)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="messages">
        {tenantBills.map((t) => (
          <CopyMessage key={t.key} label={tenantLabel(t.key)} text={tenantMessage(month, t)} />
        ))}
      </div>

      <h3>Household</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Description</th>
              {PEOPLE.map((p) => <th key={p}>{PERSON_NAMES[p]}</th>)}
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, values, fmt]) => (
              <tr key={label}>
                <td>{label}</td>
                {PEOPLE.map((p) => <td key={p}>{fmt(values[p])}</td>)}
                <td>{fmt(sumPeople(values))}</td>
              </tr>
            ))}
            <tr className="final">
              <td>Final amount (+ receives, − pays)</td>
              {PEOPLE.map((p) => <td key={p}>{formatSigned(h.final[p])}</td>)}
              <td>{formatSigned(sumPeople(h.final))}</td>
            </tr>
            <tr>
              <td>Status</td>
              {PEOPLE.map((p) => <td key={p}>{status(p)}</td>)}
              <td />
            </tr>
          </tbody>
        </table>
      </div>

      <div className="messages">
        {PEOPLE.map((p) => (
          <CopyMessage key={p} label={PERSON_NAMES[p]} text={householdMessage(month, settlement, p)} />
        ))}
      </div>
    </Card>
  );
}
