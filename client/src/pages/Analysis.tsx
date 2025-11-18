import { AnalysisTabs } from "@/components/AnalysisTabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, AlertCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";

interface Extraction {
  id: string;
  filename: string;
  uploadedAt: string;
  status: string;
  rowsExtracted?: number;
  periodAnalysis?: Record<string, string[]>;
  visitMapping?: Record<string, { visits: string[]; count: number }>;
  statistics?: {
    totalVisits: number;
    totalPeriods: number;
    totalAssessments: number;
  };
}

export default function Analysis() {
  const { data: extractions, isLoading } = useQuery<Extraction[]>({
    queryKey: ["/api/extractions"],
  });

  // Get the most recent successful extraction
  const latestExtraction = extractions?.find(e => e.status === "success" && e.periodAnalysis);

  const handleDownloadReport = () => {
    if (!latestExtraction) return;
    window.open(`/api/extractions/${latestExtraction.id}/export/csv`, '_blank');
  };

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Analysis</h1>
          <p className="text-muted-foreground mt-2">Loading analysis data...</p>
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!latestExtraction) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">Analysis</h1>
          <p className="text-muted-foreground mt-2">
            Detailed analysis of extracted clinical trial data
          </p>
        </div>
        <Card>
          <CardContent className="pt-12 pb-12 text-center">
            <AlertCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No extraction data available</h3>
            <p className="text-muted-foreground mb-6">
              Upload and extract a PDF to view analysis
            </p>
            <Button asChild>
              <a href="/extract">Extract PDF</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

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
              <p className="font-medium">{latestExtraction.filename}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Extraction Date</p>
              <p className="font-medium">
                {new Date(latestExtraction.uploadedAt).toLocaleDateString()}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Rows Extracted</p>
              <p className="font-medium">{latestExtraction.rowsExtracted || 0} rows</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <AnalysisTabs
        periodAnalysis={latestExtraction.periodAnalysis}
        visitMapping={latestExtraction.visitMapping}
        statistics={latestExtraction.statistics}
      />
    </div>
  );
}
