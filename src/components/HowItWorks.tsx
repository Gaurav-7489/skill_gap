import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Layers, Route } from "lucide-react";
import { EASE, Eyebrow } from "./ui";
import { Radar, type Axis } from "./Radar";

const steps = [
  {
    title: "Capture what you can do",
    body: "Pick skills from a library and rate each one honestly. Levels, not vague tags.",
    photo: "/photos/code.jpg",
    alt: "Lines of source code on a dark screen",
  },
  {
    title: "Compare against the role",
    body: "Choose a target role and see every gap side by side on one shape.",
    photo: "/photos/discussion.jpg",
    alt: "Two people discussing work across a laptop",
  },
  {
    title: "Follow the shortest path",
    body: "Get ordered milestones for the gaps that move you forward first.",
    photo: "/photos/presenter.jpg",
    alt: "Presenter speaking to a team in a bright open office",
  },
];

const skillChips = [
  { name: "TypeScript", level: 4 },
  { name: "System design", level: 3 },
  { name: "Stakeholder comms", level: 2 },
  { name: "Mentoring", level: 1 },
  { name: "Roadmapping", level: 2 },
  { name: "Data storytelling", level: 3 },
];

const radarAxes: Axis[] = [
  { label: "Design", value: 58, target: 90 },
  { label: "Depth", value: 82, target: 88 },
  { label: "Mentor", value: 34, target: 80 },
  { label: "Comms", value: 64, target: 84 },
  { label: "Strategy", value: 40, target: 78 },
  { label: "Delivery", value: 76, target: 86 },
];

const milestones = ["Lead a design review", "Run a mentoring cohort", "Present a 6-month roadmap", "Own one cross-team launch"];

export function HowItWorks() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
        });
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section id="how" className="relative py-28 md:py-36">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-16 max-w-2xl">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-6xl">
            Three moves. <span className="text-white/35">Zero guesswork.</span>
          </h2>
        </div>

        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <div className="space-y-6">
            {steps.map((s, i) => (
              <div
                key={s.title}
                data-index={i}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                className="min-h-[60vh] lg:min-h-[50vh] flex flex-col justify-center"
              >
                <motion.div
                  animate={{ opacity: active === i ? 1 : 0.3, x: active === i ? 0 : -6 }}
                  transition={{ duration: 0.5, ease: EASE }}
                >
                  <span className="font-mono text-xs text-violet-300">0{i + 1}</span>
                  <h3 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">{s.title}</h3>
                  <p className="mt-4 max-w-sm text-lg leading-relaxed text-white/55">{s.body}</p>
                </motion.div>
              </div>
            ))}
          </div>

          <div className="lg:sticky lg:top-28 lg:h-[calc(100vh-14rem)] lg:min-h-[520px]">
            <div className="relative h-full min-h-[480px] overflow-hidden rounded-[32px] border border-white/10 bg-panel/80 backdrop-blur-xl">
              <div className="absolute inset-0 grid-fade opacity-60" />
              <AnimatePresence mode="wait">
                <motion.div
                  key={active}
                  initial={{ opacity: 0, scale: 0.96, filter: "blur(8px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 1.02, filter: "blur(8px)" }}
                  transition={{ duration: 0.6, ease: EASE }}
                  className="absolute inset-0 grid place-items-center p-8"
                >
                  <img
                    src={steps[active].photo}
                    alt={steps[active].alt}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover opacity-40"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/70 to-panel/30" />
                  <div className="relative w-full">
                  {active === 0 && <CaptureVisual />}
                  {active === 1 && <CompareVisual />}
                  {active === 2 && <PathVisual />}
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-1.5">
                {steps.map((_, i) => (
                  <span key={i} className={`h-1.5 rounded-full transition-all duration-500 ${active === i ? "w-8 bg-violet-300" : "w-1.5 bg-white/20"}`} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function CaptureVisual() {
  return (
    <div className="w-full max-w-sm">
      <div className="mb-5 flex items-center gap-2 text-white/50">
        <Layers size={16} />
        <span className="font-mono text-xs uppercase tracking-[0.16em]">Your skill library</span>
      </div>
      <div className="flex flex-wrap gap-2.5">
        {skillChips.map((c, i) => (
          <motion.div
            key={c.name}
            initial={{ opacity: 0, y: 14, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.15 + i * 0.08, duration: 0.5, ease: EASE }}
            className="flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.05] py-2 pl-3 pr-3.5 text-sm"
          >
            <span className="grid h-4 w-4 place-items-center rounded-full bg-emerald-400/20 text-emerald-300">
              <Check size={10} strokeWidth={3} />
            </span>
            {c.name}
            <span className="ml-1 flex gap-0.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} className={`h-1 w-2.5 rounded-full ${n <= c.level ? "bg-violet-300" : "bg-white/10"}`} />
              ))}
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function CompareVisual() {
  return (
    <div className="flex flex-col items-center">
      <Radar axes={radarAxes} size={320} className="h-auto w-full max-w-[320px]" />
      <div className="mt-6 flex gap-5 font-mono text-[11px] uppercase tracking-[0.14em] text-white/50">
        <span className="flex items-center gap-2"><span className="h-2 w-4 rounded bg-gradient-to-r from-violet-400 to-cyan-300" />You</span>
        <span className="flex items-center gap-2"><span className="h-0 w-4 border-t border-dashed border-amber-300" />Staff role</span>
      </div>
    </div>
  );
}

function PathVisual() {
  return (
    <div className="w-full max-w-sm">
      <div className="mb-6 flex items-center gap-2 text-white/50">
        <Route size={16} />
        <span className="font-mono text-xs uppercase tracking-[0.16em]">Your path</span>
      </div>
      <div className="relative pl-8">
        <div className="absolute left-[11px] top-2 bottom-2 w-px bg-white/10" />
        <motion.div
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ duration: 1.4, ease: EASE }}
          style={{ transformOrigin: "top" }}
          className="absolute left-[11px] top-2 bottom-2 w-px bg-gradient-to-b from-violet-300 to-cyan-300"
        />
        <div className="space-y-5">
          {milestones.map((m, i) => (
            <motion.div
              key={m}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 + i * 0.25, duration: 0.5, ease: EASE }}
              className="relative flex items-center gap-4"
            >
              <span
                className={`absolute -left-8 grid h-6 w-6 place-items-center rounded-full border text-[10px] font-mono ${
                  i === 0 ? "border-cyan-300 bg-cyan-300 text-ink" : "border-white/20 bg-ink text-white/60"
                }`}
              >
                {i + 1}
              </span>
              <div className="flex-1 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm">{m}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
