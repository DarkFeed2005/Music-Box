import type { CSSProperties } from "react";

export default function Slider({
  value, max, onChange, label, tone = "dark", step = 1, valueText,
}: {
  value: number; max: number; onChange: (v: number) => void; label: string;
  tone?: "dark" | "light"; step?: number; valueText?: string;
}) {
  const safeMax = max > 0 ? max : 1;
  const pct = Math.min(100, Math.max(0, (value / safeMax) * 100));
  const style = {
    "--pct": `${pct}%`,
    "--fill": tone === "dark" ? "var(--color-walnut)" : "var(--color-cream)",
    "--rail": tone === "dark" ? "var(--color-brass-soft)" : "rgba(247,232,220,.25)",
  } as CSSProperties;
  return (
    <input
      type="range" className="slider" min={0} max={safeMax} step={step}
      value={Math.min(value, safeMax)} aria-label={label} aria-valuetext={valueText}
      onChange={(e) => onChange(Number(e.target.value))} style={style}
    />
  );
}
