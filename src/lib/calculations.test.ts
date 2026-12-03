import { describe, expect, it } from 'vitest';
import { calculateBill, calculateSettlement, calculateTenantBill, sumPeople, validateMonth } from './calculations';
import { householdMessage, tenantMessage } from './messages';
import { createMonth } from './storage';
import type { MonthRecord } from '../types';

const reading = (rent: number, previousReading: number, currentReading: number) =>
  ({ rent, useReadings: true, previousReading, currentReading, units: 0 });

// Tenant rents 4000 + 4000 + 3000 = 11000. A: 100→160 (60u), B: typed 40u, C: 0→50 (50u). Main meter 1000→1300 (300u), bill ₹1800.
// Meter ₹900 paid by Akash shared by all tenants; ₹600 paid by Sambhu, household only.
const base: MonthRecord = {
  ...createMonth('2026-12'),
  tenants: {
    A: reading(4000, 100, 160),
    B: { rent: 4000, useReadings: false, previousReading: 0, currentReading: 0, units: 40 },
    C: reading(3000, 0, 50),
  },
  initialReading: 1000,
  finalReading: 1300,
  companyBillAmount: 1800,
  expensesEnabled: true,
  expenses: [
    { id: '1', name: 'New meter', amount: 900, date: '2026-12-01', paidBy: 'akash', tenants: ['A', 'B', 'C'], sharedBy: [] },
    { id: '2', name: 'Plumber', amount: 600, date: '2026-12-05', paidBy: 'sambhu', tenants: [], sharedBy: ['akash', 'sambhu', 'suniti'] },
  ],
};
const withBill = { ...base, billArrived: true };

describe('tenant bills', () => {
  it('uses readings or typed units, × rate, + ticked expenses', () => {
    expect(calculateTenantBill(base, 'A')).toMatchObject({ units: 60, electricity: 600, expenseTotal: 300, total: 4900 });
    expect(calculateTenantBill(base, 'B')).toMatchObject({ units: 40, electricity: 400, total: 4700 });
    expect(calculateTenantBill(base, 'C').total).toBe(3800);
  });

  it('splits an expense only among the ticked tenants', () => {
    const m = { ...base, expenses: [{ ...base.expenses[0], tenants: ['A' as const, 'B' as const] }] };
    expect(calculateTenantBill(m, 'A').expenseTotal).toBe(450);
    expect(calculateTenantBill(m, 'C').expenseTotal).toBe(0);
  });

  it('splits an expense equally among ticked tenants and household members', () => {
    const e = { ...base.expenses[1], amount: 900, tenants: ['A' as const], sharedBy: ['akash' as const, 'sambhu' as const] };
    const m = { ...withBill, expenses: [e] };
    expect(calculateTenantBill(m, 'A').expenseTotal).toBe(300);
    expect(calculateSettlement(m).household.expenseShare).toEqual({ akash: -300, sambhu: -300, suniti: -0 });
    expect(validateMonth({ ...m, expenses: [{ ...e, tenants: [], sharedBy: [] }] })).toContain('Expense "Plumber" must be shared by at least one person.');
  });

  it('builds a copyable message', () => {
    const text = tenantMessage(base, calculateTenantBill(base, 'A'));
    expect(text).toContain('Rent A – December 2026');
    expect(text).toContain('100 → 160 = 60 units × ₹10.00 = ₹600.00');
    expect(text).toContain('New meter: ₹300.00');
    expect(text).toContain('Total payable: ₹4,900.00');
  });
});

describe('bill', () => {
  it('spec example: 300 units, ₹1800 bill, ₹10 rate', () => {
    const b = calculateBill(withBill);
    expect(b.actualUnitCost).toBe(6);
    expect(b.tenantCollection).toBe(1500); // 150 tenant units × ₹10
    expect(b.sharedCollection).toBe(900); // 150 shared units × ₹6 actual rate
    expect(b.totalCollection).toBe(2400);
    expect(b.profit).toBe(600);
    expect(b.profitPerPerson).toBe(200);
    expect(b.remainingUnits).toBe(150);
  });

  it('negative profit when the company rate is higher', () => {
    expect(calculateBill({ ...withBill, companyBillAmount: 3600 }).profit).toBe(-300); // 150 × (₹10 − ₹12)
  });
});

describe('validation', () => {
  it('accepts the sample month', () => {
    expect(validateMonth(withBill)).toEqual([]);
  });

  it('rejects tenant units above main meter, only once the bill is in', () => {
    const m = { ...withBill, finalReading: 1100 }; // 100 main < 150 tenant
    expect(validateMonth(m)).toContain('Tenant units (150) cannot exceed main meter units (100).');
    expect(validateMonth({ ...m, billArrived: false })).toEqual([]);
  });

  it('rejects negatives and backwards readings', () => {
    const negative = { ...base, tenants: { ...base.tenants, C: reading(-1, 0, 50) } };
    expect(validateMonth(negative)).toContain('Rent C rent cannot be negative.');
    const backwards = { ...base, tenants: { ...base.tenants, A: reading(4000, 200, 150) } };
    expect(validateMonth(backwards)).toContain('Rent A: current reading cannot be lower than previous.');
  });
});

describe('household settlement', () => {
  const h = calculateSettlement(withBill).household;

  it('computes every line', () => {
    expect(calculateSettlement(withBill).totalRent).toBe(11000);
    expect(h.rentIncome.akash).toBeCloseTo(11000 / 3);
    expect(h.sharedUnits).toEqual({ akash: 0, sambhu: 75, suniti: 75 });
    expect(h.sharedElectricity).toEqual({ akash: -0, sambhu: -450, suniti: -450 }); // 75 × ₹6 actual rate
    expect(h.profitShare.akash).toBe(200);
    expect(h.cleaning).toEqual({ akash: 0, sambhu: -800, suniti: 800 }); // Suniti receives 800 from Sambhu
    expect(h.expenseShare.akash).toBe(-200); // only the ₹600 household expense
    // Positive = receives. Akash 3666.67 +200 −200 +900; Sambhu 3666.67 −450 +200 −800 −200 +600; Suniti 3666.67 −450 +200 +800 −200
    expect(h.final.akash).toBeCloseTo(4566.67, 2);
    expect(h.final.sambhu).toBeCloseTo(3016.67, 2);
    expect(h.final.suniti).toBeCloseTo(4016.67, 2);
  });

  it('tenants pay in what the household receives plus the company bill', () => {
    const s = calculateSettlement(withBill);
    const tenants = s.tenantBills.reduce((sum, t) => sum + t.total, 0);
    expect(tenants - sumPeople(s.household.final)).toBeCloseTo(1800);
  });

  it('before the bill: no shared portion, no profit', () => {
    const s = calculateSettlement(base);
    expect(s.bill).toBeNull();
    expect(Object.values(s.household.sharedElectricity).every((v) => v === 0)).toBe(true); // -0 counts as 0
    expect(s.household.profitShare).toEqual({ akash: 0, sambhu: 0, suniti: 0 });
  });

  it('with expenses unticked, they are left out of every bill, share, credit and message', () => {
    const unticked = { ...withBill, expensesEnabled: false, expenses: withBill.expenses.map((e) => ({ ...e, amount: -1 })) };
    const none = calculateSettlement({ ...withBill, expenses: [] });
    const s = calculateSettlement(unticked);
    expect(s.household.final).toEqual(none.household.final);
    expect(s.tenantBills.map((t) => t.total)).toEqual(none.tenantBills.map((t) => t.total));
    expect(validateMonth(unticked)).toEqual([]); // an unticked bad expense does not block the settlement
    expect(householdMessage(unticked, s, 'sambhu')).not.toContain('Plumber');
    expect(tenantMessage(unticked, s.tenantBills[0])).not.toContain('New meter');
  });
});

describe('new month', () => {
  it('copies rents and settings; readings only when copying from an earlier month', () => {
    const next = createMonth('2027-01', withBill);
    expect(next.tenants.A).toMatchObject({ rent: 4000, previousReading: 160 });
    expect(next.initialReading).toBe(1300);

    const earlier = createMonth('2026-11', withBill, false);
    expect(earlier.tenants.A).toMatchObject({ rent: 4000, previousReading: 0, currentReading: 0 });
    expect(earlier.initialReading).toBe(0);
  });
});

describe('household message', () => {
  it('shows each line of the calculation', () => {
    const s = calculateSettlement(withBill);
    const text = householdMessage(withBill, s, 'suniti');
    expect(text).toContain('Suniti – December 2026');
    expect(text).toContain('House rent: (₹4,000.00 + ₹4,000.00 + ₹3,000.00) ÷ 3 = +₹3,666.67');
    expect(text).toContain('Shared electricity: 75 units × ₹6.00 actual rate = -₹450.00');
    expect(text).toContain('Electricity profit: (₹2,400.00 collected − ₹1,800.00 bill) ÷ 3 = +₹200.00');
    expect(text).toContain('Cleaning: Suniti receives ₹800.00 from Sambhu = +₹800.00');
    expect(text).toContain('Plumber: ₹600.00 ÷ 3 = -₹200.00');
    expect(text).toContain('Final: you receive ₹4,016.67');
    expect(householdMessage(withBill, s, 'akash')).not.toContain('Cleaning');
    expect(householdMessage(base, calculateSettlement(base), 'akash')).toContain('Electricity: pending');
  });
});
