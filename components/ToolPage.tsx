import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';
import { copyFor, jsonLdFor } from '@/lib/seo';
import type { Tool } from '@/lib/site';

/** Shared page frame for both calculators: header, title, the calculator, footer, structured data. */
export default function ToolPage({ tool, children }: { tool: Tool; children: React.ReactNode }) {
  const copy = copyFor(tool);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdFor(tool) }} />
      <SiteHeader tool={tool} />
      <main id="main" tabIndex={-1}>
        <div className="container">
          <div className="page-head">
            <h1>{copy.h1}</h1>
            <p className="lead">{copy.lead}</p>
          </div>
          {children}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
