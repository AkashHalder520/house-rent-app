import {
  PEOPLE,
  TENANTS,
  tenantLabel,
  type BillSummary,
  type Expense,
  type MonthRecord,
  type PerPerson,
  type Person,
  type Settlement,
  type Tenant,
  type TenantBill,
  type TenantKey,
} from '../types';

const perPerson = (fn: (p: Person) => number): PerPerson =>
  ({ akash: fn('akash'), sambhu: fn('sambhu'), suniti: fn('suniti') });

export const sumPeople = (values: PerPerson): number => PEOPLE.reduce((sum, p) => sum + values[p], 0);

export function tenantUnits(t: Tenant): number {
  return t.useReadings ? t.currentReading - t.previousReading : t.units;
}

/** Expenses count only while "Any additional expenses?" is ticked for the month. */
export const includedExpenses = (m: MonthRecord): Expense[] => (m.expensesEnabled ? m.expenses : []);

/** An expense is split equally among everyone ticked on it: tenants and household members. */
const sharerCount = (e: Expense): number => e.tenants.length + e.sharedBy.length;

export function tenantExpenseShare(e: Expense, key: TenantKey): number {
  return e.tenants.includes(key) ? e.amount / sharerCount(e) : 0;
}

export function householdExpenseShare(e: Expense, p: Person): number {
  return e.sharedBy.includes(p) ? e.amount / sharerCount(e) : 0;
}

/** What one tenant owes: own rent + units × internal rate + share of ticked expenses. */
export function calculateTenantBill(m: MonthRecord, key: TenantKey): TenantBill {
  const t = m.tenants[key];
  const units = tenantUnits(t);
  const electricity = units * m.internalRate;
  const expenses = includedExpenses(m)
    .filter((e) => e.tenants.includes(key))
    .map((e) => ({ name: e.name, amount: tenantExpenseShare(e, key) }));
  const expenseTotal = expenses.reduce((sum, e) => sum + e.amount, 0);
  return { key, units, rent: t.rent, electricity, expenses, expenseTotal, total: t.rent + electricity + expenseTotal };
}

/**
 * Only once the bill arrives:
 *   main meter units = final − initial reading
 *   remaining (shared) units = main − tenant units, split between Sambhu and Suniti (not Akash)
 *   actual rate = company bill ÷ main units; the shared units are charged at this rate, not the internal rate
 *   collection = tenant units × internal rate + shared units × actual rate
 *   profit = collection − company bill (= tenant units × (internal − actual rate)), split ÷ 3.
 */
export function calculateBill(m: MonthRecord): BillSummary {
  const mainMeterUnits = m.finalReading - m.initialReading;
  const tenantUnitTotal = TENANTS.reduce((sum, k) => sum + tenantUnits(m.tenants[k]), 0);
  const remainingUnits = mainMeterUnits - tenantUnitTotal;
  const actualUnitCost = mainMeterUnits > 0 ? m.companyBillAmount / mainMeterUnits : 0;
  const tenantCollection = tenantUnitTotal * m.internalRate;
  const sharedCollection = remainingUnits * actualUnitCost;
  const totalCollection = tenantCollection + sharedCollection;
  const profit = totalCollection - m.companyBillAmount;
  return {
    mainMeterUnits,
    tenantUnits: tenantUnitTotal,
    remainingUnits,
    actualUnitCost,
    tenantCollection,
    sharedCollection,
    totalCollection,
    profit,
    profitPerPerson: profit / 3,
  };
}

/** Suniti receives the cleaning amount from Sambhu (positive = receives). Net zero. */
export function calculateCleaning(m: MonthRecord): PerPerson {
  const total =
    (m.roomCleaningEnabled ? m.roomCleaningAmount : 0) +
    (m.bathroomCleaningEnabled ? m.bathroomCleaningAmount : 0);
  return { akash: 0, sambhu: -total, suniti: total };
}

export function validateMonth(m: MonthRecord): string[] {
  const errors: string[] = [];
  const numbers: [string, number][] = [
    ['Internal rate', m.internalRate],
    ['Room cleaning amount', m.roomCleaningAmount],
    ['Bathroom cleaning amount', m.bathroomCleaningAmount],
  ];
  for (const key of TENANTS) {
    const t = m.tenants[key];
    const label = tenantLabel(key);
    numbers.push([`${label} rent`, t.rent]);
    if (t.useReadings) {
      numbers.push([`${label} previous reading`, t.previousReading], [`${label} current reading`, t.currentReading]);
      if (t.currentReading < t.previousReading) errors.push(`${label}: current reading cannot be lower than previous.`);
    } else {
      numbers.push([`${label} units`, t.units]);
    }
  }
  if (m.billArrived) {
    numbers.push(
      ['Initial meter reading', m.initialReading],
      ['Final meter reading', m.finalReading],
      ['Company bill amount', m.companyBillAmount],
    );
  }
  for (const [label, value] of numbers) {
    if (!Number.isFinite(value)) errors.push(`${label} must be a number.`);
    else if (value < 0) errors.push(`${label} cannot be negative.`);
  }
  for (const e of includedExpenses(m)) {
    if (!Number.isFinite(e.amount) || e.amount < 0) errors.push(`Expense "${e.name}" amount cannot be negative.`);
    if (sharerCount(e) === 0) errors.push(`Expense "${e.name}" must be shared by at least one person.`);
  }

  if (m.billArrived) {
    const bill = calculateBill(m);
    if (m.finalReading < m.initialReading) errors.push('Final meter reading cannot be lower than initial reading.');
    else if (bill.mainMeterUnits === 0 && m.companyBillAmount > 0) errors.push('Main meter used 0 units, so the bill rate cannot be calculated.');
    if (bill.tenantUnits > bill.mainMeterUnits) {
      errors.push(`Tenant units (${bill.tenantUnits}) cannot exceed main meter units (${bill.mainMeterUnits}).`);
    }
  }
  return errors;
}

/**
 * Household settlement for Akash, Sambhu, Suniti. Each final amount:
 *   (Rent A + B + C)/3 − shared units × actual rate + profit/3 ± cleaning
 *   − their share of each expense they are ticked on + expenses they paid
 * Positive: receivable. Negative: payable.
 * Check: tenant totals − household finals = company bill (rent and expenses net to 0 inside the house).
 * Before the bill arrives, the shared portion and profit are 0 (pending).
 */
export function calculateSettlement(m: MonthRecord): Settlement {
  const tenantBills = TENANTS.map((k) => calculateTenantBill(m, k));
  const bill = m.billArrived ? calculateBill(m) : null;

  const totalRent = tenantBills.reduce((sum, t) => sum + t.rent, 0); // house rent = A + B + C, received by the household
  const paidBy = perPerson((p) => includedExpenses(m).filter((e) => e.paidBy === p).reduce((sum, e) => sum + e.amount, 0));

  const half = bill ? bill.remainingUnits / 2 : 0;
  const sharedUnits: PerPerson = { akash: 0, sambhu: half, suniti: half };
  const cleaning = calculateCleaning(m);

  const lines = {
    rentIncome: perPerson(() => totalRent / 3),
    sharedUnits,
    sharedElectricity: perPerson((p) => -sharedUnits[p] * (bill ? bill.actualUnitCost : 0)),
    profitShare: perPerson(() => (bill ? bill.profitPerPerson : 0)),
    cleaning,
    expenseShare: perPerson((p) => -includedExpenses(m).reduce((sum, e) => sum + householdExpenseShare(e, p), 0)),
    expensePaidCredit: perPerson((p) => paidBy[p]),
  };
  const final = perPerson(
    (p) =>
      lines.rentIncome[p] + lines.sharedElectricity[p] + lines.profitShare[p] +
      lines.cleaning[p] + lines.expenseShare[p] + lines.expensePaidCredit[p],
  );

  return { tenantBills, totalRent, bill, household: { ...lines, final } };
}
