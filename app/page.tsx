import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import PenRing from '@/components/PenRing';
import { copyFor, jsonLdFor, metadataFor } from '@/lib/seo';
import { TOOLS } from '@/lib/site';

export const metadata = metadataFor('home');

/**
 * The worked example on the sheet: the original site's sample marks. 18/20 at 10%, 17/20 at 10% and 42/50 at 30%
 * earn 42.7 of the 50% graded, an 85.40% (A+) so far (checked in lib/__tests__/grade.test.ts).
 */
const SAMPLE = [
  { name: 'CIA 1', marks: '18 of 20', weight: '10%' },
  { name: 'CIA 2', marks: '17 of 20', weight: '10%' },
  { name: 'Mid sem', marks: '42 of 50', weight: '30%' },
];

export default function Home() {
  const copy = copyFor('home');
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdFor('home') }} />
      <SiteHeader tool={null} />
      <main id="main" tabIndex={-1}>
        <div className="container hero">
          <div className="hero-text">
            <h1>{copy.h1}</h1>
            <p className="hero-lead">{copy.lead}</p>
            <div className="hero-actions">
              <Link className="btn btn--primary btn--lg" href={TOOLS.grade.href}>
                Open the {TOOLS.grade.name.toLowerCase()}
              </Link>
              <Link className="btn btn--lg" href={TOOLS.gpa.href}>
                Open the GPA calculator
              </Link>
            </div>
          </div>

          <figure className="sample" aria-label="Example: three marks entered give a grade so far of 85.40 percent, an A+">
            <div className="sample-sheet" aria-hidden="true">
              <ul className="sample-rows">
                {SAMPLE.map((r) => (
                  <li key={r.name}>
                    <span>{r.name}</span>
                    <span className="num">{r.marks}</span>
                    <span className="num">{r.weight}</span>
                  </li>
                ))}
              </ul>
              <div className="sample-result">
                <div>
                  <p className="result-caption">Grade so far</p>
                  <p className="sample-figure num">
                    85.40<span className="unit">%</span>
                  </p>
                </div>
                <PenRing value="A+" loop>
                  A+
                </PenRing>
              </div>
            </div>
          </figure>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
