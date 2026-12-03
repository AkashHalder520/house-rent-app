/** Household members who share the house rent and settle among themselves. */
export type Person = 'akash' | 'sambhu' | 'suniti';

export const PEOPLE: Person[] = ['akash', 'sambhu', 'suniti'];

export const PERSON_NAMES: Record<Person, string> = {
  akash: 'Akash',
  sambhu: 'Sambhu',
  suniti: 'Suniti',
};

export type PerPerson = Record<Person, number>;

/** Tenants (separate people) with their own sub-meter. They pay the household. */
export type TenantKey = 'A' | 'B' | 'C';

export const TENANTS: TenantKey[] = ['A', 'B', 'C'];

export const tenantLabel = (key: TenantKey): string => `Rent ${key}`;

export interface Tenant {
  rent: number; // this tenant's own monthly rent
  useReadings: boolean; // true: units = current − previous; false: units typed directly
  previousReading: number;
  currentReading: number;
  units: number; // used when useReadings is false
}

export interface Expense {
  id: string;
  name: string;
  amount: number;
  date: string; // YYYY-MM-DD
  paidBy: Person;
  // Everyone ticked here (tenants and household members) pays an equal part.
  tenants: TenantKey[];
  sharedBy: Person[];
}

/** Everything entered for one month. Settings live per month so history stays exact. */
export interface MonthRecord {
  id: string; // YYYY-MM
  tenants: Record<TenantKey, Tenant>;
  internalRate: number; // ₹ per unit charged internally

  billArrived: boolean;
  initialReading: number; // main meter
  finalReading: number;
  companyBillAmount: number;

  roomCleaningEnabled: boolean;
  roomCleaningAmount: number;
  bathroomCleaningEnabled: boolean;
  bathroomCleaningAmount: number;

  expensesEnabled: boolean; // "Any additional expenses?" Unticked hides the section and leaves expenses out.
  expenses: Expense[];
}

export interface TenantBill {
  key: TenantKey;
  units: number;
  rent: number;
  electricity: number; // units × internalRate
  expenses: { name: string; amount: number }[]; // their share of each expense
  expenseTotal: number;
  total: number;
}

export interface BillSummary {
  mainMeterUnits: number;
  tenantUnits: number;
  remainingUnits: number; // shared portion, split Sambhu / Suniti
  actualUnitCost: number;
  tenantCollection: number; // tenant units × internal rate
  sharedCollection: number; // shared units × actual rate
  totalCollection: number; // main meter units × internal rate
  profit: number; // collection − company bill
  profitPerPerson: number;
}

export interface HouseholdLines {
  // Every household line: positive = receives, negative = pays.
  rentIncome: PerPerson; // tenant rents ÷ 3
  sharedUnits: PerPerson;
  sharedElectricity: PerPerson;
  profitShare: PerPerson;
  cleaning: PerPerson;
  expenseShare: PerPerson;
  expensePaidCredit: PerPerson; // reimbursed for expenses they paid
  final: PerPerson;
}

export interface Settlement {
  tenantBills: TenantBill[];
  totalRent: number; // Rent A + B + C
  bill: BillSummary | null; // null until the electricity bill arrives
  household: HouseholdLines;
}
