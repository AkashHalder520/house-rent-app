import { useEffect, useState } from 'react';
import type { MonthRecord } from './types';
import { calculateSettlement, validateMonth } from './lib/calculations';
import { createMonth, loadData, saveData } from './lib/storage';
import { MonthBar } from './components/sections/MonthBar';
import { RentSection } from './components/sections/RentSection';
import { ElectricitySection } from './components/sections/ElectricitySection';
import { CleaningSection } from './components/sections/CleaningSection';
import { ExpensesSection } from './components/sections/ExpensesSection';
import { SettlementSection } from './components/sections/SettlementSection';
import { TenantsSection } from './components/sections/TenantsSection';

export default function App() {
  const [data, setData] = useState(loadData);
  useEffect(() => saveData(data), [data]);

  const month = data.months.find((m) => m.id === data.currentId) ?? data.months[0];
  const errors = validateMonth(month);
  const settlement = calculateSettlement(month);

  const update = (patch: Partial<MonthRecord>) =>
    setData((d) => ({ ...d, months: d.months.map((m) => (m.id === month.id ? { ...m, ...patch } : m)) }));

  const createOrOpen = (id: string) =>
    setData((d) => {
      if (d.months.some((m) => m.id === id)) return { ...d, currentId: id };
      // Copy rents and settings from the closest earlier month; if none, from the nearest later one (minus its meter readings).
      const sorted = [...d.months].sort((a, b) => b.id.localeCompare(a.id));
      const previous = sorted.find((m) => m.id < id);
      const month = previous ? createMonth(id, previous) : createMonth(id, sorted[sorted.length - 1], false);
      return { months: [...d.months, month], currentId: id };
    });

  const deleteMonth = (id: string) =>
    setData((d) => {
      const months = d.months.filter((m) => m.id !== id);
      return { months, currentId: months[0].id };
    });

  return (
    <main>
      <header>
        <h1>House Rent & Electricity</h1>
        <MonthBar
          months={data.months}
          currentId={month.id}
          onSelect={createOrOpen}
          onDelete={deleteMonth}
        />
      </header>

      <div className="dashboard">
        <RentSection month={month} totalRent={settlement.totalRent} />
        <TenantsSection month={month} update={update} />
        <ElectricitySection month={month} update={update} settlement={settlement} />
        <ExpensesSection month={month} update={update} />
        <CleaningSection month={month} update={update} />
      </div>

      {errors.length > 0 ? (
        <section className="card errors" role="alert">
          <h2>Fix these to see the settlement</h2>
          <ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </section>
      ) : (
        <SettlementSection month={month} settlement={settlement} />
      )}
    </main>
  );
}
