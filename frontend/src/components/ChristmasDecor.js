import React from "react";
import { Sparkles } from "lucide-react";

export function ChristmasTreeIcon({ size = 34, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path d="M32 4L35 12L43 12L36.5 17L39 25L32 20L25 25L27.5 17L21 12L29 12L32 4Z" fill="#E7CB83" />
      <path d="M32 16L17 34H47L32 16Z" fill="#1E6B50" stroke="#E7CB83" strokeWidth="1.2" />
      <path d="M32 27L13 48H51L32 27Z" fill="#14523C" stroke="#E7CB83" strokeWidth="1.2" />
      <rect x="27" y="48" width="10" height="10" rx="2" fill="#7A4A23" />
      <circle cx="27" cy="31" r="2.2" fill="#C93B42" />
      <circle cx="37" cy="39" r="2.4" fill="#E7CB83" />
      <circle cx="23" cy="43" r="2.2" fill="#E7CB83" />
      <circle cx="34" cy="44" r="2.1" fill="#C93B42" />
    </svg>
  );
}

export function OrnamentDivider({ label = "Giáng Sinh 2026" }) {
  return (
    <div className="xmas-divider">
      <span className="d-inline-flex align-items-center gap-2 small fw-bold text-uppercase" style={{ color: "var(--xmas-gold)", letterSpacing: "0.14em" }}>
        <Sparkles size={15} />
        {label}
        <Sparkles size={15} />
      </span>
    </div>
  );
}
