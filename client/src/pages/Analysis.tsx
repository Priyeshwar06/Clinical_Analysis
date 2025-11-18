import { AnalysisTabs } from "@/components/AnalysisTabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

//todo: remove mock functionality
const mockPeriodAnalysis = {
  'Screening': ['V1', 'V2'],
  'Induction': ['V3', 'V4', 'V5'],
  'Maintenance': ['V6', 'V7', 'V8', 'V9'],
  'Follow-up': ['V10'],
};

const mockVisitMapping = {
  'Informed Consent (ICF)': { visits: ['V1'], count: 1 },
  'Physical Examination': { visits: ['V1', 'V3', 'V9'], count: 3 },
  'Laboratory Tests': { visits: ['V2', 'V4', 'V6', 'V8'], count: 4 },
  'ECG Assessment': { visits: ['V1', 'V5', 'V9'], count: 3 },
  'Vital Signs': { visits: ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9'], count: 9 },
  'Adverse Events': { visits: ['V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9'], count: 7 },
};

const mockStatistics = {
  totalVisits: 10,
  totalPeriods: 4,
  totalAssessments: 15,
};

export default function Analysis() {
  const handleDownloadReport = () => {
    console.log('Download analysis report');
    //todo: remove mock functionality - implement actual download
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">Analysis</h1>
          <p className="text-muted-foreground mt-2">
            Detailed analysis of extracted clinical trial data
          </p>
        </div>
        <Button onClick={handleDownloadReport} data-testid="button-download-report">
          <Download className="w-4 h-4 mr-2" />
          Download Report
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Document Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Document</p>
              <p className="font-medium">Protocol_Phase2_2024.pdf</p>
            </div>
            <div>
              <p className="text-muted-foreground">Extraction Date</p>
              <p className="font-medium">January 15, 2024</p>
            </div>
            <div>
              <p className="text-muted-foreground">Rows Extracted</p>
              <p className="font-medium">142 rows</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <AnalysisTabs
        periodAnalysis={mockPeriodAnalysis}
        visitMapping={mockVisitMapping}
        statistics={mockStatistics}
      />
    </div>
  );
}
