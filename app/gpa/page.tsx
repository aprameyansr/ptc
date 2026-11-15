import GpaCalculator from '@/components/GpaCalculator';
import ToolPage from '@/components/ToolPage';
import { metadataFor } from '@/lib/seo';

export const metadata = metadataFor('gpa');

export default function GpaPage() {
  return (
    <ToolPage tool="gpa">
      <GpaCalculator />
    </ToolPage>
  );
}
