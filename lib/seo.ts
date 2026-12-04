import type { Metadata } from 'next';
import { absolute, AUTHOR, SITE_NAME, TOOLS, type Tool } from './site';

export type PageKey = 'home' | Tool;

interface Copy {
  path: string;
  title: string;
  description: string;
  h1: string;
  lead: string;
  shareTitle: string;
  keywords: string[];
  features?: string[];
}

const COPY: Record<PageKey, Copy> = {
  home: {
    path: '/',
    title: `${SITE_NAME}: grade and GPA calculators for university students`,
    description:
      'Free grade and GPA calculators. See your course grade from CIA, mid sem and lab marks, what the end sem needs, and the easiest grades for your target CGPA.',
    h1: 'Know your grade before results day',
    lead: 'Two calculators for your marks, grades, GPA and CGPA.',
    shareTitle: SITE_NAME,
    keywords: ['grade calculator', 'GPA calculator', 'CGPA calculator', 'end sem marks needed', 'student calculator'],
  },
  grade: {
    path: TOOLS.grade.href,
    title: `Grade calculator: your course grade and what you need on the end sem | ${SITE_NAME}`,
    description:
      'Work out your course grade from weighted CIA, mid sem, lab and assignment marks, and see exactly what you need on the end sem for an O, A+ or any grade.',
    h1: 'Grade calculator',
    lead: 'Your grade from the marks you have, and what the end sem needs for the grade you want.',
    shareTitle: TOOLS.grade.name,
    keywords: ['grade calculator', 'end sem marks needed', 'internal marks calculator', 'weighted grade calculator', 'CIA marks'],
    features: [
      'Weighted grade from CIA, mid sem, lab and assignment marks',
      'Marks needed on the remaining assessments for each grade',
      'Course presets for theory, theory with lab and theory with assignment',
    ],
  },
  gpa: {
    path: TOOLS.gpa.href,
    title: `GPA calculator and CGPA planner: grades you need for a target | ${SITE_NAME}`,
    description:
      'Calculate your semester GPA and cumulative GPA from credits and grades, or find the easiest grade combinations for your target CGPA.',
    h1: 'GPA calculator',
    lead: 'Work out your semester GPA and cumulative GPA, or plan the grades you need for your target CGPA.',
    shareTitle: TOOLS.gpa.name,
    keywords: ['GPA calculator', 'CGPA calculator', 'CGPA planner', 'target CGPA', '10 point GPA'],
    features: [
      'Semester GPA from credits and grades on a 10-point scale',
      'Cumulative GPA from previous credits and this semester’s grades',
      'Average needed this semester for a target CGPA',
      'Easiest grade plans that respect the grades each course allows',
    ],
  },
};

export function copyFor(page: PageKey) {
  return COPY[page];
}

export function metadataFor(page: PageKey): Metadata {
  const { path, title, description, keywords, shareTitle } = COPY[page];
  // The share card lives next to each page: /opengraph-image, /grade/opengraph-image, /gpa/opengraph-image.
  const image = `${path === '/' ? '' : path}/opengraph-image`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    keywords,
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_IN', url: path, title: shareTitle, description },
    twitter: { card: 'summary_large_image', title: shareTitle, description, images: [image] },
    robots: { index: true, follow: true },
  };
}

const ids = {
  website: absolute('/#website'),
  author: absolute('/#author'),
};

/** JSON-LD for a page: the website and its author, plus the calculator and its breadcrumb on a calculator page. */
export function jsonLdFor(page: PageKey) {
  const { path, description, features } = COPY[page];
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebSite',
      '@id': ids.website,
      url: absolute('/'),
      name: SITE_NAME,
      description: COPY.home.description,
      inLanguage: 'en-IN',
      publisher: { '@id': ids.author },
    },
    { '@type': 'Person', '@id': ids.author, name: AUTHOR },
  ];
  if (page !== 'home') {
    const url = absolute(path);
    graph.push(
      {
        '@type': 'WebApplication',
        '@id': `${url}#app`,
        name: TOOLS[page].name,
        url,
        description,
        applicationCategory: 'EducationalApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true,
        featureList: features,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
        isPartOf: { '@id': ids.website },
        author: { '@id': ids.author },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: absolute('/') },
          { '@type': 'ListItem', position: 2, name: TOOLS[page].name, item: url },
        ],
      },
    );
  }
  // Escape "<" so the JSON can never close the script tag.
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}
