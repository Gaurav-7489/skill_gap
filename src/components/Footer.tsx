import { Logo } from "./ui";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.06] px-6 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 md:flex-row">
        <Logo />
        <nav className="flex gap-6 text-sm text-white/45">
          <a href="#how" className="hover:text-white">How it works</a>
          <a href="#platform" className="hover:text-white">Platform</a>
          <a href="#features" className="hover:text-white">Features</a>
          <a href="#teams" className="hover:text-white">Teams</a>
        </nav>
        <p className="font-mono text-xs text-white/30">© {new Date().getFullYear()} Skill Gap</p>
      </div>
    </footer>
  );
}
