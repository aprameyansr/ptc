import Link from 'next/link';
import { AUTHOR, REPO_URL, SITE_NAME, TOOLS } from '@/lib/site';

export default function SiteFooter() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <p>
          {SITE_NAME} works out grades the way the grade sheet does: a weighted average of your marks, with O starting
          at exactly 91. Everything you type stays in this browser. Built by {AUTHOR}.
        </p>
        <nav aria-label="Footer">
          <ul>
            <li>
              <Link href={TOOLS.grade.href}>{TOOLS.grade.name}</Link>
            </li>
            <li>
              <Link href={TOOLS.gpa.href}>{TOOLS.gpa.name}</Link>
            </li>
            <li>
              <Link href="/license">License</Link>
            </li>
            <li>
              <a className="footer-icon" href={REPO_URL} rel="noopener" aria-label="Source code on GitHub" title="Source code on GitHub">
                <GitHubMark />
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}

/** GitHub's mark, drawn in the text colour so it stays monochrome in both themes. */
function GitHubMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
    </svg>
  );
}
