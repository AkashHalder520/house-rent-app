interface Props {
  label: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  suffix?: string;
}

export function NumberField({ label, value, onChange, disabled, suffix }: Props) {
  return (
    <label className="field">
      <span>
        {label}
        {suffix && <small> ({suffix})</small>}
      </span>
      <input
        type="number"
        inputMode="decimal"
        step="any"
        min={0}
        value={Number.isFinite(value) && value !== 0 ? value : ''}
        placeholder="0"
        disabled={disabled}
        onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
      />
    </label>
  );
}
