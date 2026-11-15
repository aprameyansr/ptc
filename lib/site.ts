/**
 * Site-wide names and URLs. Everything lives on one domain: the landing page at /, the calculators at /grade and
 * /gpa, and the license at /license.
 */

export const SITE_NAME = 'Pass the Class';
export const AUTHOR = 'Aprameyan';

const trim = (u: string) => u.replace(/\/+$/, '');

/** Public address of the site, used for canonical URLs, the sitemap and share cards. */
export const SITE_URL = trim(process.env.NEXT_PUBLIC_SITE_URL || 'https://ptc.aprameyansr.me');

/** The GitHub repository the footer's GitHub icon opens. NEXT_PUBLIC_REPO_URL overrides it (for a fork, say). */
export const REPO_URL = trim(process.env.NEXT_PUBLIC_REPO_URL || 'https://github.com/aprameyansr/ptc');

export type Tool = 'grade' | 'gpa';

export const TOOLS: Record<Tool, { name: string; short: string; href: string }> = {
  grade: { name: 'Grade calculator', short: 'Grade', href: '/grade' },
  gpa: { name: 'GPA calculator', short: 'GPA', href: '/gpa' },
};

/** Absolute URL for a path on this site. */
export const absolute = (path: string) => `${SITE_URL}${path === '/' ? '/' : path}`;
