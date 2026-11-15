import Link from 'next/link';
import Calculator from 'kubai-icons-react/icons/calculator';
import GraduationCap from 'kubai-icons-react/icons/graduation-cap';
import Logo from './Logo';
import ShortcutsDialog from './ShortcutsDialog';
import ThemeToggle from './ThemeToggle';
import { SITE_NAME, TOOLS, type Tool } from '@/lib/site';

export default function SiteHeader({ tool }: { tool: Tool | null }) {
  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <Link className="wordmark" href="/" aria-label={`${SITE_NAME}, home`}>
          <Logo />
          <span className="wordmark-text">{SITE_NAME}</span>
        </Link>
        <nav aria-label="Calculators">
          <div className="tool-nav">
            {(['grade', 'gpa'] as const).map((t) => (
              <Link key={t} href={TOOLS[t].href} aria-current={t === tool ? 'page' : undefined} data-kubai-trigger>
                {t === 'grade' ? <Calculator size={20} trigger="parent" /> : <GraduationCap size={20} trigger="parent" />}
                <span className="full">{TOOLS[t].name}</span>
                <span className="short">{TOOLS[t].short}</span>
              </Link>
            ))}
          </div>
        </nav>
        <div className="bar-actions">
          {tool && <ShortcutsDialog />}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
