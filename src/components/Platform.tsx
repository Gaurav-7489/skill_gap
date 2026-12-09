import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  ClipboardList,
  Compass,
  FileSearch,
  FileText,
  LayoutGrid,
  LineChart,
  Map,
  Mic,
  Settings,
  Target,
  User,
  type LucideIcon,
} from "lucide-react";
import { EASE, Eyebrow, Reveal } from "./ui";

type Item = { name: string; icon: LucideIcon; line: string };
type Group = { name: string; photo: string; alt: string; items: Item[] };

const groups: Group[] = [
  {
    name: "Career planner",
    photo: "/photos/laptop-desk.jpg",
    alt: "Developer working at a desk with a laptop",
    items: [
      { name: "My profile", icon: User, line: "One honest picture of where you stand." },
      { name: "Resume analyzer", icon: FileSearch, line: "See which skills your resume proves." },
      { name: "Resume builder", icon: FileText, line: "Write it again around the role you want." },
      { name: "Career explorer", icon: Compass, line: "Browse paths you have not considered." },
      { name: "Job matching", icon: BriefcaseBusiness, line: "Roles ranked by how close you already are." },
    ],
  },
  {
    name: "Skills planner",
    photo: "/photos/code.jpg",
    alt: "Lines of source code on a dark screen",
    items: [
      { name: "Skill gap analysis", icon: Target, line: "Every gap, sized and ordered." },
      { name: "Learning roadmap", icon: Map, line: "A sequence you can actually finish." },
    ],
  },
  {
    name: "Interview planner",
    photo: "/photos/discussion.jpg",
    alt: "Two people discussing work across a laptop",
    items: [{ name: "Mock interviews", icon: Mic, line: "Practice the questions your gap predicts." }],
  },
  {
    name: "Application planner",
    photo: "/photos/high-five.jpg",
    alt: "Two colleagues high-fiving across a desk",
    items: [{ name: "Application tracker", icon: ClipboardList, line: "Every application, one clear status." }],
  },
];

const standalone = [
  { name: "Overview", icon: LayoutGrid },
  { name: "Career analytics", icon: LineChart },
  { name: "Settings", icon: Settings },
];

export function Platform() {
  const [active, setActive] = useState(0);
  const group = groups[active];

  return (
    <section id="platform" className="relative py-28 md:py-36">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal className="mb-16 max-w-2xl">
          <Eyebrow>Platform</Eyebrow>
          <h2 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-6xl">
            Every step, <span className="text-gradient">one place.</span>
          </h2>
        </Reveal>

        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <nav aria-label="Platform areas" className="flex flex-col gap-2">
            {groups.map((g, i) => {
              const isActive = i === active;
              return (
                <button
                  key={g.name}
                  onClick={() => setActive(i)}
                  className={`group relative flex items-center justify-between rounded-2xl border px-5 py-4 text-left transition-colors duration-300 ${
                    isActive ? "border-white/15 text-white" : "border-transparent text-white/50 hover:text-white/80"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="platform-pill"
                      className="absolute inset-0 -z-10 rounded-2xl bg-white/[0.06]"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                  <span className="text-base font-medium">{g.name}</span>
                  <span className="font-mono text-xs text-white/35">{String(g.items.length).padStart(2, "0")}</span>
                </button>
              );
            })}

            <div className="mt-4 grid grid-cols-1 gap-2">
              {standalone.map((s) => (
                <div key={s.name} className="flex items-center gap-3 rounded-2xl border border-white/[0.06] px-5 py-3.5 text-sm text-white/50">
                  <s.icon size={16} className="text-white/40" />
                  {s.name}
                </div>
              ))}
            </div>
          </nav>

          <div className="relative min-h-[520px] overflow-hidden rounded-[32px] border border-white/10 bg-panel/80 backdrop-blur-xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={group.name}
                initial={{ opacity: 0, filter: "blur(8px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: "blur(8px)" }}
                transition={{ duration: 0.45, ease: EASE }}
                className="flex h-full flex-col"
              >
                <div className="relative h-56 overflow-hidden md:h-64">
                  <motion.img
                    key={group.photo}
                    src={group.photo}
                    alt={group.alt}
                    loading="lazy"
                    decoding="async"
                    initial={{ scale: 1.12 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 1.4, ease: EASE }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/40 to-transparent" />
                  <h3 className="absolute bottom-6 left-6 text-3xl font-semibold tracking-tight md:left-8">{group.name}</h3>
                </div>

                <ul className="grid flex-1 gap-3 p-4 md:grid-cols-2 md:p-6">
                  {group.items.map((item, i) => (
                    <motion.li
                      key={item.name}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.12 + i * 0.07, duration: 0.5, ease: EASE }}
                      whileHover={{ y: -3 }}
                      className="group flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-colors hover:border-white/20 hover:bg-white/[0.06]"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-500/15 text-violet-200">
                        <item.icon size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center justify-between gap-2 text-sm font-semibold">
                          {item.name}
                          <ArrowUpRight size={14} className="text-white/30 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white/70" />
                        </p>
                        <p className="mt-1 text-sm text-white/45">{item.line}</p>
                      </div>
                    </motion.li>
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
