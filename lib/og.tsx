import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { copyFor, type PageKey } from './seo';
import { SITE_NAME, SITE_URL } from './site';

export const OG_SIZE = { width: 1200, height: 630 };

const fontDir = join(process.cwd(), 'node_modules/@fontsource/epilogue/files');

/** The share card: the answer sheet, with the page's headline and one line, and a grade circled in pen. */
export async function ogImage(page: PageKey) {
  const [regular, bold] = await Promise.all([
    readFile(join(fontDir, 'epilogue-latin-400-normal.woff')),
    readFile(join(fontDir, 'epilogue-latin-700-normal.woff')),
  ]);
  const copy = copyFor(page);
  const host = `${new URL(SITE_URL).host}${copy.path === '/' ? '' : copy.path}`;
  const ink = '#141414';
  const paper = '#fdfdfb';
  const teal = '#00766f';

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: paper, color: ink, fontFamily: 'Epilogue', padding: '64px 72px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 32, fontWeight: 700, letterSpacing: '-0.02em' }}>
          <svg width="44" height="44" viewBox="0 0 32 32" fill="none">
            <path d="M21 5.6C15 3.8 6.6 6.9 5.7 14.3c-.8 6.8 4.4 12.2 10.9 12.2 6.4 0 10.9-4.7 10.6-10.9-.3-4.8-3.5-8.5-8.5-9.6-1.8-.4-3.6 0-5.1.6" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M11 16.4l3.6 3.6 7-7.8" stroke={teal} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {SITE_NAME}
        </div>
        <div style={{ display: 'flex', borderTop: `2px solid ${ink}`, marginTop: 40 }} />
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'space-between', gap: 48 }}>
          <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 760 }}>
            <div style={{ fontSize: page === 'home' ? 84 : 104, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.02 }}>{copy.h1}</div>
            <div style={{ fontSize: 36, lineHeight: 1.35, marginTop: 28, color: '#3a3a3a' }}>{copy.lead}</div>
          </div>
          <div style={{ display: 'flex', position: 'relative', width: 240, height: 210, alignItems: 'center', justifyContent: 'center' }}>
            <svg width="240" height="210" viewBox="0 0 96 84" style={{ position: 'absolute', top: 0, left: 0 }}>
              <path d="M62 9 C 38 4, 9 16, 7 41 C 5 64, 30 79, 54 77 C 78 75, 92 58, 89 37 C 86 16, 64 5, 41 9 C 34 10, 28 13, 24 16" fill="none" stroke={teal} strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            <div style={{ fontSize: 108, fontWeight: 700, letterSpacing: '-0.04em' }}>{page === 'gpa' ? '10' : 'O'}</div>
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#5a5a5a' }}>{host}</div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: 'Epilogue', data: regular, weight: 400, style: 'normal' },
        { name: 'Epilogue', data: bold, weight: 700, style: 'normal' },
      ],
    },
  );
}
