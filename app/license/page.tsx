import type { Metadata } from 'next';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { AUTHOR, REPO_URL, SITE_NAME } from '@/lib/site';

export const metadata: Metadata = {
  title: { absolute: `License | ${SITE_NAME}` },
  description: `${SITE_NAME} is free software under the GNU Affero General Public License v3.0. What that lets you do, and what it asks in return.`,
  alternates: { canonical: '/license' },
  openGraph: { type: 'website', siteName: SITE_NAME, url: '/license', title: `License | ${SITE_NAME}`, images: ['/opengraph-image'] },
  twitter: { card: 'summary_large_image', title: `License | ${SITE_NAME}`, images: ['/opengraph-image'] },
};

const AGPL_URL = 'https://www.gnu.org/licenses/agpl-3.0.html';

const CREDITS = [
  { name: 'Kubai Icons', href: 'https://icons.kubai.design/', license: 'MIT' },
  { name: 'Epilogue typeface', href: 'https://fonts.google.com/specimen/Epilogue', license: 'SIL Open Font License 1.1' },
  { name: 'Motion', href: 'https://motion.dev/', license: 'MIT' },
  { name: 'Next.js and React', href: 'https://nextjs.org/', license: 'MIT' },
];

export default function LicensePage() {
  return (
    <>
      <SiteHeader tool={null} />
      <main id="main" tabIndex={-1}>
        <div className="container">
          <div className="prose">
          <h1>License</h1>
          <p className="lead">
            {SITE_NAME} is free software. Copyright © 2026 {AUTHOR}.
          </p>

          <h2>GNU Affero General Public License v3.0</h2>
          <p>
            You may use, study, share and change the code. If you share a changed version, or run one as a website that
            other people use, you must publish its complete source code under this same license and keep the copyright
            notice. The software comes with no warranty.
          </p>
          <div className="actions">
            <a className="btn" href={AGPL_URL} rel="noopener">
              Read the full license
            </a>
            <a className="btn btn--quiet" href={`${REPO_URL}/blob/main/LICENSE.md`} rel="noopener">
              The license file on GitHub
            </a>
          </div>

          <h2>Built with</h2>
          <ul className="ruled">
            {CREDITS.map((c) => (
              <li key={c.name}>
                <a href={c.href} rel="noopener">
                  {c.name}
                </a>
                <span>{c.license}</span>
              </li>
            ))}
          </ul>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
