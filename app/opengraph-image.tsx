import { ogImage, OG_SIZE } from '@/lib/og';

export const alt = 'Pass the Class: grade and GPA calculators';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return ogImage('home');
}
