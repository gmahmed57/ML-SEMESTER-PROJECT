import { motion } from "framer-motion";
import React, { useId } from "react";

interface KpiStatCardProps {
  label: string;
  value: React.ReactNode;
  subtext: React.ReactNode;
  icon: React.ReactNode;
  accentColor: string;
  iconBg: string;
  sparkline?: number[];
  topAccent?: string;
  pulseAlert?: boolean;
  delay?: number;
  ringPct?: number | null;
  ringLabel?: string;
}

const EASE = [0.22, 1, 0.36, 1] as const;

export function KpiStatCard({
  label,
  value,
  subtext,
  icon,
  accentColor,
  iconBg,
  sparkline,
  topAccent,
  pulseAlert = false,
  delay = 0,
}: KpiStatCardProps): React.JSX.Element {
  const gradId = useId();

  let linePath = "";
  let areaPath = "";
  if (sparkline && sparkline.length >= 2) {
    const pts = sparkline.slice(0, 24);
    const w = 92;
    const h = 38;
    const coords = pts.map((v, i) => {
      const x = (i / (pts.length - 1)) * w;
      const clamped = Math.max(0, Math.min(1, v));
      const y = h - 4 - clamped * (h - 8);
      return [x, y] as const;
    });
    linePath = coords
      .map(([x, y], idx) => `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
      .join(" ");
    areaPath = `${linePath} L${w},${h} L0,${h} Z`;
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.22, delay, ease: EASE }}
      className="tx-kpi-card"
      style={{ overflow: "hidden" }}
    >
      {topAccent && (
        <motion.span
          aria-hidden="true"
          animate={pulseAlert ? { opacity: [0.45, 1, 0.45] } : { opacity: 1 }}
          transition={pulseAlert ? { repeat: Infinity, duration: 1.6, ease: "easeInOut" } : undefined}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "3px",
            background: topAccent,
          }}
        />
      )}

      {/* Top Row: Clean Rounded Icon Chip */}
      <div className="tx-kpi-head">
        <span style={{ position: "relative", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
          {pulseAlert && (
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0.85, opacity: 0.7 }}
              animate={{ scale: 1.65, opacity: 0 }}
              transition={{ duration: 1.5, ease: EASE, repeat: Infinity, repeatDelay: 0.35 }}
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: "50%",
                border: `2px solid ${accentColor}`,
                pointerEvents: "none",
              }}
            />
          )}
          <span
            className="tx-kpi-icon"
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              background: iconBg,
              color: accentColor,
            }}
          >
            {icon}
          </span>
        </span>
      </div>

      {/* Bottom Block: Full-Width Label + Metric/Sparkline Row */}
      <div>
        <div style={{ fontSize: "12.5px", color: "var(--tx-ink-secondary)", fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {label}
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "8px", marginTop: "6px" }}>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: "27px",
                fontWeight: 700,
                letterSpacing: "-0.025em",
                color: "var(--tx-ink)",
                fontVariantNumeric: "tabular-nums",
                lineHeight: 1.15,
              }}
            >
              {value}
            </div>
            <div style={{ fontSize: "11.5px", color: "var(--tx-ink-muted)", marginTop: "6px", lineHeight: 1.35 }}>
              {subtext}
            </div>
          </div>

          {linePath && (
            <svg
              width="72"
              height="34"
              viewBox="0 0 92 38"
              fill="none"
              aria-hidden="true"
              style={{ flexShrink: 0 }}
            >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accentColor} stopOpacity="0.22" />
                <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={areaPath} fill={`url(#${gradId})`} />
            <motion.path
              d={linePath}
              stroke={accentColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.7, delay: delay + 0.08, ease: EASE }}
            />
          </svg>
        )}
        </div>
      </div>
    </motion.section>
  );
}
