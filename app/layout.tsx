import type { Metadata, Viewport } from 'next';
import { Epilogue } from 'next/font/google';
import { AUTHOR, SITE_NAME, SITE_URL } from '@/lib/site';
import './globals.css';

const epilogue = Epilogue({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-epilogue',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  authors: [{ name: AUTHOR }],
  creator: AUTHOR,
  formatDetection: { telephone: false },
  appleWebApp: { title: SITE_NAME, capable: true, statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fdfdfb' },
    { media: '(prefers-color-scheme: dark)', color: '#121212' },
  ],
};

// Applies a saved theme before first paint, so there is no flash of the wrong theme.
const themeScript = `try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t;var f=function(){document.querySelectorAll('meta[name=theme-color]').forEach(function(m){m.setAttribute('content',t==='dark'?'#121212':'#fdfdfb')})};f();document.addEventListener('DOMContentLoaded',f)}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={epilogue.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to the calculator
        </a>
        {children}
      </body>
    </html>
  );
}
