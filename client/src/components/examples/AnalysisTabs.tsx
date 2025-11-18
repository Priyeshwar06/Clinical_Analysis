import { AnalysisTabs } from '../AnalysisTabs';

const mockPeriodAnalysis = {
  'Screening': ['V1', 'V2'],
  'Induction': ['V3', 'V4', 'V5'],
  'Maintenance': ['V6', 'V7', 'V8', 'V9'],
};

const mockVisitMapping = {
  'ICF': { visits: ['V1'], count: 1 },
  'Physical Exam': { visits: ['V1', 'V3', 'V9'], count: 3 },
  'Lab Tests': { visits: ['V2', 'V4', 'V6', 'V8'], count: 4 },
  'ECG': { visits: ['V1', 'V5', 'V9'], count: 3 },
};

const mockStatistics = {
  totalVisits: 9,
  totalPeriods: 3,
  totalAssessments: 15,
};

export default function AnalysisTabsExample() {
  return (
    <div className="p-8">
      <AnalysisTabs
        periodAnalysis={mockPeriodAnalysis}
        visitMapping={mockVisitMapping}
        statistics={mockStatistics}
      />
    </div>
  );
}
