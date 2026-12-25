export function Bars({ items }: { items: { label: string; value: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="bars">
      {items.map((i) => (
        <div className="bar-col" key={i.label} title={`${i.label}: ${Math.round(i.value)}`}>
          <div className="bar" style={{ height: `${(i.value / max) * 100}%` }} />
          <span>{i.label}</span>
        </div>
      ))}
    </div>
  );
}
