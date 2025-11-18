import { DataTableViewer } from '../DataTableViewer';

const mockData = [
  { Visit: 'V1', Period: 'Screening', Day: 'Day -28', Assessment: 'ICF', Status: 'Complete' },
  { Visit: 'V2', Period: 'Screening', Day: 'Day -14', Assessment: 'Physical Exam', Status: 'Complete' },
  { Visit: 'V3', Period: 'Induction', Day: 'Day 0', Assessment: 'Randomization', Status: 'Pending' },
  { Visit: 'V4', Period: 'Induction', Day: 'Day 14', Assessment: 'Lab Tests', Status: 'Scheduled' },
  { Visit: 'V5', Period: 'Maintenance', Day: 'Day 28', Assessment: 'Follow-up', Status: 'Scheduled' },
];

export default function DataTableViewerExample() {
  return (
    <div className="p-8">
      <DataTableViewer 
        data={mockData} 
        title="Visit Schedule"
        onDownload={() => console.log('Download clicked')}
      />
    </div>
  );
}
