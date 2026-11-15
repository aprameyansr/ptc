import { ogImage, OG_SIZE } from '@/lib/og';

export const alt = 'Pass the Class: GPA calculator';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return ogImage('gpa');
}
