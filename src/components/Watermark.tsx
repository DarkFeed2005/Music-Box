export default function Watermark({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <p className={`select-none text-center text-sm ${light ? "text-cream/60" : "text-muted"} ${className}`}>
      Made by <span className={`font-display text-base font-semibold tracking-wide ${light ? "text-cream" : "text-walnut"}`}>KpolitX</span>
    </p>
  );
}
