import { PERSON_NAMES, TENANTS, tenantLabel, type MonthRecord, type Person, type Settlement, type TenantBill } from '../types';
import { householdExpenseShare, includedExpenses } from './calculations';
import { formatINR, formatMonth, formatSigned, formatUnits } from './format';

/** Plain-text bill for one tenant, ready to paste into WhatsApp/SMS. */
export function tenantMessage(m: MonthRecord, bill: TenantBill): string {
  const t = m.tenants[bill.key];
  const meter = t.useReadings
    ? `${formatUnits(t.previousReading)} → ${formatUnits(t.currentReading)} = ${formatUnits(bill.units)} units`
    : `${formatUnits(bill.units)} units`;
  const lines = [
    `${tenantLabel(bill.key)} – ${formatMonth(m.id)}`,
    '',
    `House rent: ${formatINR(bill.rent)}`,
    `Electricity: ${meter} × ${formatINR(m.internalRate)} = ${formatINR(bill.electricity)}`,
  ];
  if (bill.expenses.length > 0) {
    lines.push('Additional expenses:');
    for (const e of bill.expenses) lines.push(`  ${e.name}: ${formatINR(e.amount)}`);
  }
  lines.push('', `Total payable: ${formatINR(bill.total)}`);
  return lines.join('\n');
}

/** Plain-text breakdown of one household member's share, showing how each line is calculated. */
export function householdMessage(m: MonthRecord, s: Settlement, p: Person): string {
  const h = s.household;
  const rents = TENANTS.map((k) => formatINR(m.tenants[k].rent)).join(' + ');
  const lines = [
    `${PERSON_NAMES[p]} – ${formatMonth(m.id)}`,
    '(+ receives, − pays)',
    '',
    `House rent: (${rents}) ÷ 3 = ${formatSigned(h.rentIncome[p])}`,
  ];
  if (!s.bill) {
    lines.push('Electricity: pending (bill not arrived yet)');
  } else {
    if (h.sharedUnits[p] > 0) {
      lines.push(`Shared electricity: ${formatUnits(h.sharedUnits[p])} units × ${formatINR(s.bill.actualUnitCost)} actual rate = ${formatSigned(h.sharedElectricity[p])}`);
    }
    lines.push(
      `Electricity profit: (${formatINR(s.bill.totalCollection)} collected − ${formatINR(m.companyBillAmount)} bill) ÷ 3 = ${formatSigned(h.profitShare[p])}`,
    );
  }
  const cleaning = Math.abs(h.cleaning[p]);
  if (cleaning > 0) {
    lines.push(`Cleaning: Suniti receives ${formatINR(cleaning)} from Sambhu = ${formatSigned(h.cleaning[p])}`);
  }
  for (const e of includedExpenses(m).filter((x) => x.sharedBy.includes(p))) {
    const people = e.tenants.length + e.sharedBy.length;
    lines.push(`${e.name}: ${formatINR(e.amount)} ÷ ${people} = ${formatSigned(-householdExpenseShare(e, p))}`);
  }
  if (h.expensePaidCredit[p] > 0) {
    lines.push(`Expenses you paid (returned): ${formatSigned(h.expensePaidCredit[p])}`);
  }
  const final = Math.round(h.final[p] * 100) / 100;
  lines.push('', final >= 0 ? `Final: you receive ${formatINR(final)}` : `Final: you pay ${formatINR(-final)}`);
  return lines.join('\n');
}
