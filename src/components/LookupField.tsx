import { Button, Input } from 'antd';

export default function LookupField({
  value,
  onLookup,
  lookupLabel,
  placeholder,
  width = 280,
}: {
  value: string;
  onLookup: () => void;
  lookupLabel: string;
  placeholder?: string;
  width?: number;
}) {
  return (
    <span className="lookup-field">
      <Input value={value} readOnly placeholder={placeholder ?? lookupLabel} style={{ width }} />
      <Button size="small" className="lookup-btn" onClick={onLookup} title={`Cari ${lookupLabel}`}>
        [...]
      </Button>
    </span>
  );
}
