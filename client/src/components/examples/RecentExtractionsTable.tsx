import { RecentExtractionsTable } from '../RecentExtractionsTable';

const mockExtractions = [
  {
    id: '1',
    filename: 'Protocol_Phase2_2024.pdf',
    date: '2024-01-15',
    status: 'success' as const,
    rowsExtracted: 142,
  },
  {
    id: '2',
    filename: 'Visit_Schedule_V3.pdf',
    date: '2024-01-14',
    status: 'success' as const,
    rowsExtracted: 89,
  },
  {
    id: '3',
    filename: 'Trial_Document_Draft.pdf',
    date: '2024-01-14',
    status: 'processing' as const,
  },
  {
    id: '4',
    filename: 'Assessment_Matrix.pdf',
    date: '2024-01-13',
    status: 'failed' as const,
  },
];

export default function RecentExtractionsTableExample() {
  return (
    <div className="p-8">
      <RecentExtractionsTable extractions={mockExtractions} />
    </div>
  );
}
