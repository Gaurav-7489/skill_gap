import { motion } from "framer-motion";
import { Briefcase, Lock, Users } from "lucide-react";
import { EASE, Eyebrow, Reveal, SpotlightCard } from "./ui";

export function Bento() {
  return (
    <section id="features" className="relative py-28 md:py-36">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal className="mb-16 max-w-2xl">
          <Eyebrow>Features</Eyebrow>
          <h2 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-6xl">
            Built to be <span className="text-gradient">looked at.</span>
          </h2>
        </Reveal>

        <div className="grid auto-rows-[minmax(220px,auto)] gap-4 md:grid-cols-3">
          <Reveal className="md:col-span-2" id="teams">
            <SpotlightCard className="h-full p-6 md:p-8">
              <div className="flex items-start justify-between gap-6">
                <div>
                  <Users className="text-violet-300" size={20} />
                  <h3 className="mt-4 text-2xl font-semibold tracking-tight">Team coverage at a glance</h3>
                  <p className="mt-2 max-w-xs text-sm text-white/50">Spot the skills nobody on the team holds yet.</p>
                </div>
              </div>
              <Heatmap />
            </SpotlightCard>
          </Reveal>

          <Reveal delay={0.1}>
            <SpotlightCard className="flex h-full flex-col p-6 md:p-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/40">Readiness</p>
              <div className="grid flex-1 place-items-center py-4">
                <Ring value={0.72} />
              </div>
              <p className="text-sm text-white/50">Weighted by the role you picked.</p>
            </SpotlightCard>
          </Reveal>

          <Reveal>
            <SpotlightCard className="flex h-full flex-col p-6 md:p-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/40">Weekly practice</p>
              <Bars />
            </SpotlightCard>
          </Reveal>

          <Reveal delay={0.1} className="md:col-span-2">
            <SpotlightCard className="h-full p-6 md:p-8">
              <Briefcase className="text-amber-300" size={20} />
              <h3 className="mt-4 text-xl font-semibold tracking-tight">Role library</h3>
              <ul className="mt-5 space-y-3">
                {[
                  ["Staff Engineer", 72],
                  ["Product Designer II", 81],
                  ["Engineering Manager", 54],
                ].map(([name, pct], i) => (
                  <li key={name as string} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                    <div className="flex justify-between text-sm">
                      <span>{name}</span>
                      <span className="font-mono text-white/50">{pct}%</span>
                    </div>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${pct}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 1, delay: 0.2 + i * 0.15, ease: EASE }}
                        className="h-full rounded-full bg-gradient-to-r from-amber-300 to-rose-300"
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </SpotlightCard>
          </Reveal>

          <Reveal className="md:col-span-3" delay={0.15}>
            <SpotlightCard className="flex h-full flex-col justify-between gap-8 p-6 md:flex-row md:items-end md:p-8">
              <div className="max-w-md">
                <Lock className="text-cyan-300" size={20} />
                <h3 className="mt-4 text-2xl font-semibold tracking-tight">Private by default</h3>
                <p className="mt-2 text-sm text-white/50">Your profile stays yours. Share a view only when you choose to.</p>
              </div>
              <div className="flex items-center gap-3">
                {["Ada", "Ravi", "Mina"].map((n, i) => (
                  <div key={n} className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-1.5 pr-4 text-sm">
                    <span
                      className="grid h-7 w-7 place-items-center rounded-full text-[11px] font-semibold text-ink"
                      style={{ background: ["#c4b5fd", "#67e8f9", "#fde68a"][i] }}
                    >
                      {n[0]}
                    </span>
                    {n}
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Heatmap() {
  const skills = ["Design", "Depth", "Mentor", "Comms", "Strategy", "Delivery"];
  const people = 18;
  // deterministic pseudo-random so the grid is stable across renders
  let s = 7;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const cells = skills.map(() => Array.from({ length: people }, () => rnd()));

  return (
    <div className="mt-8 space-y-1.5">
      {skills.map((skill, r) => (
        <div key={skill} className="flex items-center gap-3">
          <span className="w-16 shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">{skill}</span>
          <div className="grid flex-1 gap-1" style={{ gridTemplateColumns: `repeat(${people}, minmax(0, 1fr))` }}>
            {cells[r].map((v, c) => (
              <motion.span
                key={c}
                initial={{ opacity: 0, scale: 0.4 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: (r * people + c) * 0.006, duration: 0.4 }}
                className="aspect-square rounded-[4px]"
                style={{
                  background:
                    v > 0.8
                      ? "linear-gradient(135deg,#a78bfa,#22d3ee)"
                      : v > 0.5
                        ? "rgba(167,139,250,0.55)"
                        : v > 0.25
                          ? "rgba(167,139,250,0.2)"
                          : "rgba(255,255,255,0.05)",
                }}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Ring({ value }: { value: number }) {
  const size = 150;
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = size / 2;
  const circ = 2 * Math.PI * r;
  return (
    <div className="relative">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id="ring-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a78bfa" />
            <stop offset="1" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <circle cx={c} cy={c} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={stroke} />
        <motion.circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke="url(#ring-g)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          whileInView={{ strokeDashoffset: circ * (1 - value) }}
          viewport={{ once: true }}
          transition={{ duration: 1.6, ease: EASE }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <div className="text-center">
          <p className="text-4xl font-semibold tracking-tight">{Math.round(value * 100)}%</p>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">ready</p>
        </div>
      </div>
    </div>
  );
}

function Bars() {
  const data = [40, 65, 52, 80, 58, 92, 70];
  const days = ["M", "T", "W", "T", "F", "S", "S"];
  return (
    <div className="mt-6 flex flex-1 items-end gap-2.5">
      {data.map((h, i) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-2">
          <div className="flex h-36 w-full items-end overflow-hidden rounded-xl bg-white/[0.03]">
            <motion.div
              initial={{ height: 0 }}
              whileInView={{ height: `${h}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1, delay: i * 0.07, ease: EASE }}
              className={`w-full rounded-xl ${i === 5 ? "bg-gradient-to-t from-amber-300 to-rose-300" : "bg-gradient-to-t from-violet-500/70 to-cyan-300/80"}`}
            />
          </div>
          <span className="font-mono text-[10px] text-white/35">{days[i]}</span>
        </div>
      ))}
    </div>
  );
}
