import React, { useMemo } from "react";

function SnowEffect({ enabled = true }) {
  const flakes = useMemo(() => {
    return Array.from({ length: 18 }, (_, i) => ({
      id: i,
      left: `${(i * 5.7 + (i % 3) * 2) % 98}%`,
      size: `${9 + (i % 4) * 3}px`,
      duration: `${10 + (i % 6) * 2.5}s`,
      delay: `${-(i * 1.1)}s`,
      symbol: i % 3 === 0 ? "✦" : "❄",
    }));
  }, []);

  if (!enabled) return null;

  return (
    <div className="xmas-snow-container" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="xmas-snowflake"
          style={{
            left: f.left,
            fontSize: f.size,
            animationDuration: f.duration,
            animationDelay: f.delay,
          }}
        >
          {f.symbol}
        </span>
      ))}
    </div>
  );
}

export default SnowEffect;
