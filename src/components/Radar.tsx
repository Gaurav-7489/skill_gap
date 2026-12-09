import { motion } from "framer-motion";
import { EASE } from "./ui";

export type Axis = { label: string; value: number; target?: number };

type Props = {
  axes: Axis[];
  size?: number;
  showTarget?: boolean;
  className?: string;
};

function point(i: number, n: number, r: number, c: number): [number, number] {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
  return [c + Math.cos(a) * r, c + Math.sin(a) * r];
}

function polygon(values: number[], radius: number, c: number) {
  return values
    .map((v, i) => point(i, values.length, (radius * v) / 100, c).join(","))
    .join(" ");
}

export function Radar({ axes, size = 300, showTarget = true, className }: Props) {
  const c = size / 2;
  const radius = size / 2 - 52;
  const n = axes.length;
  const current = axes.map((a) => a.value);
  const target = axes.map((a) => a.target ?? 100);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className={className}
      role="img"
      aria-label="Skill radar comparing current level with target role"
      style={{ overflow: "visible" }}
    >
      <defs>
        <linearGradient id="radar-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bfa" stopOpacity="0.6" />
          <stop offset="1" stopColor="#22d3ee" stopOpacity="0.35" />
        </linearGradient>
        <radialGradient id="radar-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#a78bfa" stopOpacity="0.25" />
          <stop offset="1" stopColor="#a78bfa" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx={c} cy={c} r={radius} fill="url(#radar-glow)" />

      {[25, 50, 75, 100].map((r) => (
        <polygon
          key={r}
          points={polygon(Array(n).fill(r), radius, c)}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={1}
        />
      ))}

      {axes.map((_, i) => {
        const [x, y] = point(i, n, radius, c);
        return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="rgba(255,255,255,0.07)" />;
      })}

      {showTarget && (
        <motion.polygon
          points={polygon(target, radius, c)}
          fill="rgba(251,191,36,0.05)"
          stroke="rgba(251,191,36,0.75)"
          strokeWidth={1.5}
          strokeDasharray="4 6"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.7, duration: 0.8 }}
        />
      )}

      <motion.polygon
        points={polygon(current, radius, c)}
        fill="url(#radar-fill)"
        stroke="#c4b5fd"
        strokeWidth={2}
        style={{ transformOrigin: "50% 50%", transformBox: "view-box" }}
        initial={{ scale: 0, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.2, ease: EASE }}
      />

      {current.map((v, i) => {
        const [x, y] = point(i, n, (radius * v) / 100, c);
        return (
          <motion.circle
            key={i}
            cx={x}
            cy={y}
            r={3.5}
            fill="#07070b"
            stroke="#22d3ee"
            strokeWidth={2}
            initial={{ opacity: 0, scale: 0 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.9 + i * 0.06, type: "spring", stiffness: 300, damping: 18 }}
            style={{ transformOrigin: `${x}px ${y}px`, transformBox: "view-box" }}
          />
        );
      })}

      {axes.map((a, i) => {
        const [x, y] = point(i, n, radius + 22, c);
        const cos = Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / n);
        const anchor = cos > 0.2 ? "start" : cos < -0.2 ? "end" : "middle";
        return (
          <text
            key={a.label}
            x={x}
            y={y + 4}
            textAnchor={anchor}
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
            fill="rgba(244,244,248,0.55)"
            style={{ textTransform: "uppercase", letterSpacing: "0.08em" }}
          >
            {a.label}
          </text>
        );
      })}
    </svg>
  );
}
