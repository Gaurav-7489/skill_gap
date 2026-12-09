import { motion } from "framer-motion";
import { EASE, Eyebrow, Reveal } from "./ui";

const cards = [
  {
    src: "/photos/laptop-desk.jpg",
    alt: "Developer at a desk with a laptop showing code",
    title: "Engineers",
    line: "See the gap between senior and staff.",
  },
  {
    src: "/photos/high-five.jpg",
    alt: "Two colleagues high-fiving across a desk",
    title: "Managers",
    line: "Grow your team with a shared map.",
  },
  {
    src: "/photos/portrait-woman.jpg",
    alt: "Smiling professional in a blazer",
    title: "Career changers",
    line: "Know exactly what the next role needs.",
  },
];

export function Gallery() {
  return (
    <section className="relative py-12 md:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal className="mb-14 max-w-2xl">
          <Eyebrow>Who it's for</Eyebrow>
          <h2 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-6xl">
            Built for the people <span className="text-gradient">doing the work.</span>
          </h2>
        </Reveal>

        <div className="grid gap-4 md:grid-cols-3">
          {cards.map((c, i) => (
            <Reveal key={c.title} delay={i * 0.1}>
              <motion.article
                whileHover="hover"
                initial="rest"
                className="group relative aspect-[4/5] overflow-hidden rounded-[28px] border border-white/10 bg-panel"
              >
                <motion.img
                  src={c.src}
                  alt={c.alt}
                  loading="lazy"
                  decoding="async"
                  variants={{ rest: { scale: 1 }, hover: { scale: 1.06 } }}
                  transition={{ duration: 1.1, ease: EASE }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 md:p-7">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-violet-200/80">0{i + 1}</p>
                  <h3 className="mt-2 text-2xl font-semibold tracking-tight">{c.title}</h3>
                  <motion.p
                    variants={{ rest: { opacity: 0.7, y: 0 }, hover: { opacity: 1, y: -2 } }}
                    transition={{ duration: 0.4, ease: EASE }}
                    className="mt-2 text-sm text-white/70"
                  >
                    {c.line}
                  </motion.p>
                </div>
              </motion.article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
