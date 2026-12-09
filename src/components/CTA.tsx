import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Button, EASE, Reveal } from "./ui";

export function CTA() {
  return (
    <section id="analyze" className="relative px-6 pb-28 md:pb-36">
      <Reveal className="relative mx-auto max-w-6xl overflow-hidden rounded-[36px] border border-white/10 bg-panel px-6 py-20 text-center md:py-28">
        <div className="pointer-events-none absolute inset-0">
          <div className="blob -top-24 left-1/4 h-80 w-80 bg-violet-600/40" />
          <div className="blob -bottom-24 right-1/4 h-80 w-80 bg-cyan-500/30" style={{ animationDelay: "-9s" }} />
        </div>
        <div className="absolute inset-0 grid-fade opacity-50" />

        <div className="relative">
          <div className="mx-auto mb-8 grid h-16 w-16 place-items-center">
            <motion.span
              className="absolute h-16 w-16 rounded-full border border-violet-300/40"
              animate={{ scale: [1, 1.6], opacity: [0.7, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut" }}
            />
            <motion.span
              className="absolute h-16 w-16 rounded-full border border-cyan-300/40"
              animate={{ scale: [1, 1.6], opacity: [0.7, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut", delay: 1.2 }}
            />
            <span className="h-3 w-3 rounded-full bg-gradient-to-br from-violet-300 to-cyan-300 shadow-[0_0_24px_#a78bfa]" />
          </div>

          <h2 className="mx-auto max-w-3xl text-4xl font-semibold leading-[1.02] tracking-[-0.035em] md:text-7xl">
            Find your gap. <span className="text-gradient">Close it.</span>
          </h2>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3, duration: 0.8, ease: EASE }}
            className="mt-10 flex flex-wrap justify-center gap-3"
          >
            <Button href="#top" className="!px-7 !py-4">
              Map my skills
              <ArrowUpRight size={16} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Button>
            <Button variant="glass" href="#how" className="!px-7 !py-4">
              See how it works
            </Button>
          </motion.div>
        </div>
      </Reveal>
    </section>
  );
}
