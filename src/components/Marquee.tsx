const skills = [
  "System design", "TypeScript", "Stakeholder comms", "SQL", "Mentoring", "Figma",
  "Roadmapping", "Python", "Data storytelling", "Negotiation", "Terraform", "User research",
];

export function Marquee() {
  const row = [...skills, ...skills];
  return (
    <section aria-label="Skills tracked" className="relative border-y border-white/[0.06] bg-white/[0.015] py-6">
      <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
        <div className="marquee-track flex w-max gap-4 pr-4">
          {row.map((s, i) => (
            <span key={i} className="flex items-center gap-4 whitespace-nowrap font-mono text-sm text-white/40">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-300/70" />
              {s}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
