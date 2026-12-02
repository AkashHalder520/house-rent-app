import { TENANTS, tenantLabel, type MonthRecord, type Tenant, type TenantKey } from '../../types';
import { tenantUnits } from '../../lib/calculations';
import { formatINR, formatUnits } from '../../lib/format';
import { Card } from '../ui/Card';
import { NumberField } from '../ui/NumberField';

interface Props {
  month: MonthRecord;
  update: (patch: Partial<MonthRecord>) => void;
}

export function TenantsSection({ month, update }: Props) {
  const setTenant = (key: TenantKey, patch: Partial<Tenant>) =>
    update({ tenants: { ...month.tenants, [key]: { ...month.tenants[key], ...patch } } });

  return (
    <Card title="Tenants (Rent A, B, C)">
      <NumberField label="Electricity rate" suffix="₹/unit" value={month.internalRate} onChange={(v) => update({ internalRate: v })} />
      {TENANTS.map((key) => {
        const t = month.tenants[key];
        const units = tenantUnits(t);
        return (
          <fieldset key={key} className="tenant">
            <legend>{tenantLabel(key)}</legend>
            <div className="grid">
              <NumberField label="Rent" suffix="₹" value={t.rent} onChange={(v) => setTenant(key, { rent: v })} />
              <label className="field">
                <span>Units from</span>
                <select value={t.useReadings ? 'readings' : 'units'} onChange={(e) => setTenant(key, { useReadings: e.target.value === 'readings' })}>
                  <option value="readings">Meter readings</option>
                  <option value="units">Units directly</option>
                </select>
              </label>
              {t.useReadings ? (
                <>
                  <NumberField label="Previous reading" value={t.previousReading} onChange={(v) => setTenant(key, { previousReading: v })} />
                  <NumberField label="Current reading" value={t.currentReading} onChange={(v) => setTenant(key, { currentReading: v })} />
                </>
              ) : (
                <NumberField label="Units" value={t.units} onChange={(v) => setTenant(key, { units: v })} />
              )}
            </div>
            <p className="calc">
              {formatUnits(units)} units × {formatINR(month.internalRate)} = <strong>{formatINR(units * month.internalRate)}</strong>
            </p>
          </fieldset>
        );
      })}
    </Card>
  );
}
