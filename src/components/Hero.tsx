import { useRef, type MouseEvent } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight, Check, Sparkles, TrendingUp } from "lucide-react";
import { Button, EASE, Eyebrow } from "./ui";
import { Radar, type Axis } from "./Radar";

const headline = ["See", "the", "distance"];
const headline2 = ["between", "you", "and"];

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden pt-36 pb-24 md:pt-44 md:pb-32">
      {/* ambient light */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="grid-fade absolute inset-0 opacity-70" />
        <div className="blob -left-40 top-10 h-[480px] w-[480px] bg-violet-600/40" />
        <div className="blob right-[-10%] top-40 h-[420px] w-[420px] bg-cyan-500/30" style={{ animationDelay: "-7s" }} />
        <div className="blob left-1/3 bottom-0 h-[360px] w-[360px] bg-amber-400/15" style={{ animationDelay: "-13s" }} />
      </div>

      <div className="mx-auto grid max-w-6xl items-center gap-16 px-6 lg:grid-cols-[1.2fr_1fr] lg:gap-10">
        <div>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.7, ease: EASE }}>
            <Eyebrow>Skill gap analysis</Eyebrow>
          </motion.div>

          <h1 className="mt-7 text-[52px] font-semibold leading-[0.98] tracking-[-0.035em] md:text-[68px] lg:text-[76px]">
            <WordLine words={headline} delay={0.2} />
            <WordLine words={headline2} delay={0.42} />
            <motion.span
              initial={{ opacity: 0, y: 40, filter: "blur(12px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ delay: 0.66, duration: 1, ease: EASE }}
              className="text-gradient block pb-2"
            >
              your next role.
            </motion.span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.8, ease: EASE }}
            className="mt-7 max-w-md text-lg leading-relaxed text-white/55"
          >
            Skill Gap lines up what you can do today against what a role needs, then draws the shortest path across.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.05, duration: 0.8, ease: EASE }}
            className="mt-10 flex flex-wrap items-center gap-3"
          >
            <Button href="#analyze" className="!px-6 !py-3.5">
              Map my skills
              <ArrowUpRight size={16} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Button>
            <Button variant="glass" href="#how" className="!px-6 !py-3.5">
              See how it works
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.3, duration: 1 }}
            className="mt-12 flex items-center gap-4"
          >
            <div className="flex -space-x-2">
              {["bg-violet-400", "bg-cyan-400", "bg-amber-300", "bg-rose-400"].map((c) => (
                <span key={c} className={`h-8 w-8 rounded-full border-2 border-ink ${c}`} />
              ))}
            </div>
            <p className="text-sm text-white/45">Built for engineers, designers, PMs and the managers who grow them.</p>
          </motion.div>
        </div>

        <Mockup />
      </div>
    </section>
  );
}

function WordLine({ words, delay }: { words: string[]; delay: number }) {
  return (
    <span className="block">
      {words.map((w, i) => (
        <motion.span
          key={w + i}
          initial={{ opacity: 0, y: "0.6em", rotateX: -60 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ delay: delay + i * 0.09, duration: 0.9, ease: EASE }}
          className="mr-[0.22em] inline-block origin-bottom md:whitespace-nowrap"
        >
          {w}
        </motion.span>
      ))}
    </span>
  );
}

const axes: Axis[] = [
  { label: "Design", value: 58, target: 90 },
  { label: "Depth", value: 82, target: 88 },
  { label: "Mentor", value: 34, target: 80 },
  { label: "Comms", value: 64, target: 84 },
  { label: "Strategy", value: 40, target: 78 },
  { label: "Delivery", value: 76, target: 86 },
];

const gaps = axes
  .map((a) => ({ ...a, gap: (a.target ?? 100) - a.value }))
  .sort((a, b) => b.gap - a.gap)
  .slice(0, 4);

function Mockup() {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotX = useSpring(useTransform(my, [-0.5, 0.5], [7, -7]), { stiffness: 140, damping: 18 });
  const rotY = useSpring(useTransform(mx, [-0.5, 0.5], [-9, 9]), { stiffness: 140, damping: 18 });

  function onMove(e: MouseEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  }

  return (
    <div className="relative mx-auto w-full max-w-[520px] [perspective:1400px]" onMouseMove={onMove} onMouseLeave={() => { mx.set(0); my.set(0); }} ref={ref}>
      <motion.div
        initial={{ opacity: 0, y: 60, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.5, duration: 1.2, ease: EASE }}
        style={{ rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" }}
        className="relative rounded-[28px] border border-white/10 bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-[1px] shadow-[0_40px_120px_-20px_rgba(124,58,237,0.5)]"
      >
        <div className="rounded-[27px] bg-panel/95 p-5 backdrop-blur-xl md:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">Target role</p>
              <p className="mt-1 text-lg font-semibold tracking-tight">Staff Engineer</p>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
              <TrendingUp size={14} />
              72% ready
            </div>
          </div>

          <div className="relative mt-2 grid place-items-center">
            <Radar axes={axes} size={320} className="h-auto w-full max-w-[320px]" />
            <Float className="absolute left-0 top-6" delay={0}>
              <Chip color="cyan">Mentorship +46</Chip>
            </Float>
            <Float className="absolute right-0 bottom-10" delay={1.2}>
              <Chip color="amber">Strategy +38</Chip>
            </Float>
          </div>

          <div className="mt-4 space-y-3">
            {gaps.map((g, i) => (
              <GapRow key={g.label} label={g.label} value={g.value} target={g.target ?? 100} delay={1.1 + i * 0.12} />
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 1.8, duration: 0.7, ease: EASE }}
            className="mt-5 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
          >
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-500/20 text-violet-200">
                <Sparkles size={16} />
              </span>
              <div>
                <p className="text-sm font-medium">Next step: lead a mentoring cohort</p>
                <p className="text-xs text-white/40">Closes the biggest gap first</p>
              </div>
            </div>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-ink">
              <Check size={15} strokeWidth={3} />
            </span>
          </motion.div>
        </div>
      </motion.div>

      <p className="mt-4 text-center font-mono text-[11px] uppercase tracking-[0.18em] text-white/30">Example profile</p>
    </div>
  );
}

function GapRow({ label, value, target, delay }: { label: string; value: number; target: number; delay: number }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="text-white/70">{label}</span>
        <span className="font-mono text-white/40">
          {value} <span className="text-white/20">→</span> <span className="text-amber-300/80">{target}</span>
        </span>
      </div>
      <div className="relative h-2 overflow-visible rounded-full bg-white/[0.06]">
        <motion.div
          initial={{ width: 0 }}
          whileInView={{ width: `${value}%` }}
          viewport={{ once: true }}
          transition={{ delay, duration: 1.1, ease: EASE }}
          className="h-full rounded-full bg-gradient-to-r from-violet-400 to-cyan-300"
        />
        <motion.span
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: delay + 0.8 }}
          className="absolute top-1/2 h-3.5 w-[2px] -translate-y-1/2 rounded bg-amber-300 shadow-[0_0_8px_#fbbf24]"
          style={{ left: `${target}%` }}
        />
      </div>
    </div>
  );
}

function Float({ children, className, delay }: { children: React.ReactNode; className?: string; delay: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1, y: [0, -8, 0] }}
      transition={{
        opacity: { delay: 1.4 + delay, duration: 0.6 },
        scale: { delay: 1.4 + delay, duration: 0.6, ease: EASE },
        y: { delay: 1.4 + delay, duration: 4.5, repeat: Infinity, ease: "easeInOut" },
      }}
    >
      {children}
    </motion.div>
  );
}

function Chip({ children, color }: { children: React.ReactNode; color: "cyan" | "amber" }) {
  const cls =
    color === "cyan"
      ? "border-cyan-300/25 bg-cyan-300/10 text-cyan-200 shadow-[0_0_30px_-8px_#22d3ee]"
      : "border-amber-300/25 bg-amber-300/10 text-amber-200 shadow-[0_0_30px_-8px_#fbbf24]";
  return <span className={`rounded-full border px-3 py-1.5 font-mono text-[11px] backdrop-blur ${cls}`}>{children}</span>;
}
