import { PEOPLE, PERSON_NAMES, TENANTS, tenantLabel, type MonthRecord } from '../../types';
import { formatINR } from '../../lib/format';
import { Breakdown, Card } from '../ui/Card';

interface Props {
  month: MonthRecord;
  totalRent: number;
}

/** House rent is the sum of tenant rents (entered in the tenant cards), received ÷ 3. */
export function RentSection({ month, totalRent }: Props) {
  return (
    <Card title="House rent">
      <Breakdown
        rows={[
          ...TENANTS.map((k): [string, string] => [tenantLabel(k), formatINR(month.tenants[k].rent)]),
          ['Total (A + B + C)', formatINR(totalRent)],
          ...PEOPLE.map((p): [string, string] => [`${PERSON_NAMES[p]} receives (÷ 3)`, formatINR(totalRent / 3)]),
        ]}
      />
      <p className="hint">Edit each tenant's rent in the Tenants section.</p>
    </Card>
  );
}
