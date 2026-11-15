import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { SITE_NAME, TOOLS } from '@/lib/site';

export const metadata: Metadata = {
  title: { absolute: `Page not found | ${SITE_NAME}` },
  description: 'This page doesn’t exist. The grade calculator and the GPA calculator are one click away.',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <>
      <SiteHeader tool={null} />
      <main id="main" tabIndex={-1}>
        <div className="container lost">
          <p className="lost-code" aria-hidden="true">404</p>
          <h1>This page isn’t on the syllabus</h1>
          <p>The link may be old or mistyped. Both calculators are still here.</p>
          <div className="lost-actions">
            <Link className="btn btn--primary" href={TOOLS.grade.href}>
              Open the {TOOLS.grade.name.toLowerCase()}
            </Link>
            <Link className="btn" href={TOOLS.gpa.href}>
              Open the {TOOLS.gpa.name.replace('calculator', '').trim()} calculator
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
