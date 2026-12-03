import { PEOPLE, TENANTS, type MonthRecord, type Tenant, type TenantKey } from '../types';

const STORAGE_KEY = 'house-rent-app:v2';

export interface AppData {
  months: MonthRecord[];
  currentId: string;
}

export const currentMonthId = (): string => new Date().toISOString().slice(0, 7);

const newTenant = (previous: Tenant | undefined, copyReadings: boolean): Tenant => {
  const lastReading = copyReadings && previous?.useReadings ? previous.currentReading : 0;
  return {
    rent: previous?.rent ?? 0,
    useReadings: previous?.useReadings ?? true,
    previousReading: lastReading,
    currentReading: lastReading,
    units: 0,
  };
};

/**
 * New month copies settings and tenant rents from `previous`.
 * With copyReadings, every meter starts where that month ended (only valid when `previous` is earlier).
 */
export function createMonth(id: string, previous?: MonthRecord, copyReadings = true): MonthRecord {
  const lastReading = copyReadings ? (previous?.finalReading ?? 0) : 0;
  return {
    id,
    tenants: Object.fromEntries(TENANTS.map((k) => [k, newTenant(previous?.tenants[k], copyReadings)])) as Record<TenantKey, Tenant>,
    internalRate: previous?.internalRate ?? 10,
    billArrived: false,
    initialReading: lastReading,
    finalReading: lastReading,
    companyBillAmount: 0,
    roomCleaningEnabled: previous?.roomCleaningEnabled ?? true,
    roomCleaningAmount: previous?.roomCleaningAmount ?? 500,
    bathroomCleaningEnabled: previous?.bathroomCleaningEnabled ?? true,
    bathroomCleaningAmount: previous?.bathroomCleaningAmount ?? 300,
    expensesEnabled: false,
    expenses: [],
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw) as AppData;
      if (Array.isArray(data.months) && data.months.length > 0) {
        for (const m of data.months) {
          // Older months: keep the section on where expenses were already entered.
          m.expensesEnabled ??= m.expenses.length > 0;
          // Expenses saved before household ticks existed: no tenants meant all three shared it.
          for (const e of m.expenses) e.sharedBy ??= e.tenants.length ? [] : [...PEOPLE];
        }
        return data;
      }
    }
  } catch {
    // Corrupt or blocked storage: start fresh rather than crash.
  }
  const id = currentMonthId();
  return { months: [createMonth(id)], currentId: id };
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage full or blocked; the in-memory state still works for this session.
  }
}
