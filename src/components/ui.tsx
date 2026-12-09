import { motion, type HTMLMotionProps } from "framer-motion";
import type { ReactNode, MouseEvent } from "react";
import clsx from "clsx";

export const EASE = [0.22, 1, 0.36, 1] as const;

export function Logo({ className }: { className?: string }) {
  return (
    <a href="#top" className={clsx("group inline-flex items-center gap-2.5", className)} aria-label="Skill Gap home">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <defs>
          <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a78bfa" />
            <stop offset="1" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="9" fill="#14141f" stroke="rgba(255,255,255,.1)" />
        <path d="M8 22 L16 10 L24 22" fill="none" stroke="url(#logo-g)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="16" cy="10" r="2.6" fill="#22d3ee" />
      </svg>
      <span className="text-[15px] font-semibold tracking-tight">Skill Gap</span>
    </a>
  );
}

type BtnProps = {
  href?: string;
  variant?: "primary" | "ghost" | "glass";
  children: ReactNode;
  className?: string;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
};

const variants = {
  primary:
    "bg-white text-ink hover:bg-violet-100 shadow-[0_0_0_1px_rgba(255,255,255,.2),0_10px_40px_-10px_rgba(167,139,250,.7)]",
  ghost: "text-white/80 hover:text-white hover:bg-white/5",
  glass: "border border-white/12 bg-white/[0.06] text-white/90 hover:bg-white/[0.12] backdrop-blur",
};

export function Button({ href = "#", variant = "primary", children, className, onClick }: BtnProps) {
  return (
    <motion.a
      href={href}
      onClick={onClick}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className={clsx(
        "group inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-colors",
        variants[variant],
        className,
      )}
    >
      {children}
    </motion.a>
  );
}

export function Reveal({
  children,
  delay = 0,
  className,
  ...rest
}: { children: ReactNode; delay?: number; className?: string } & Omit<HTMLMotionProps<"div">, "children">) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40, filter: "blur(10px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.9, delay, ease: EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-white/60">
      <span className="h-1.5 w-1.5 rounded-full bg-cyan shadow-[0_0_10px_#22d3ee]" />
      {children}
    </div>
  );
}

export function SpotlightCard({ children, className }: { children: ReactNode; className?: string }) {
  function onMove(e: MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
    e.currentTarget.style.setProperty("--mo", "1");
  }
  function onLeave(e: MouseEvent<HTMLDivElement>) {
    e.currentTarget.style.setProperty("--mo", "0");
  }
  return (
    <div
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={clsx(
        "spotlight rounded-3xl border border-white/10 bg-panel/70 backdrop-blur-xl transition-colors duration-500 hover:border-white/20",
        className,
      )}
    >
      {children}
    </div>
  );
}
