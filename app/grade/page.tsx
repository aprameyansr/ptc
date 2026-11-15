import GradeCalculator from '@/components/GradeCalculator';
import ToolPage from '@/components/ToolPage';
import { metadataFor } from '@/lib/seo';

export const metadata = metadataFor('grade');

export default function GradePage() {
  return (
    <ToolPage tool="grade">
      <GradeCalculator />
    </ToolPage>
  );
}
