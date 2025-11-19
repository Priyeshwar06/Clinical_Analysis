import { AnalysisTabs } from "@/components/AnalysisTabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, AlertCircle, FileText } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { VisitCountChart } from "@/components/VisitCountChart";
import { CollectionFrequencyChart } from "@/components/CollectionFrequencyChart";
import { NotationCountsTable } from "@/components/NotationCountsTable";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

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
    visitCollectionCounts?: Record<string, number>;
    collectionItemFrequency?: Record<string, number>;
    windowPeriods?: Record<string, string>;
    daysAndWeeks?: Record<string, { days?: string; weeks?: string }>;
    notationCounts?: Record<string, number>;
  };
}

export default function Analysis() {
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [generatedReport, setGeneratedReport] = useState<string | null>(null);
  const { toast } = useToast();

  const { data: extractions, isLoading } = useQuery<Extraction[]>({
    queryKey: ["/api/extractions"],
  });

  // Get the most recent successful extraction
  const latestExtraction = extractions?.find(e => e.status === "success" && e.periodAnalysis);

  const generateReportMutation = useMutation({
    mutationFn: async (extractionId: string) => {
      const response = await fetch(`/api/extractions/${extractionId}/generate-report`, {
        method: 'POST',
      });
      if (!response.ok) {
        throw new Error('Failed to generate report');
      }
      return response.json();
    },
    onSuccess: (data) => {
      setGeneratedReport(data.report);
      setReportDialogOpen(true);
      toast({
        title: "Report Generated",
        description: "AI-powered analysis report has been generated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to generate report. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleDownloadCSV = () => {
    if (!latestExtraction) return;
    window.open(`/api/extractions/${latestExtraction.id}/export/csv`, '_blank');
  };

  const handleDownloadJSON = async () => {
    if (!latestExtraction) return;
    try {
      const response = await fetch(`/api/extractions/${latestExtraction.id}/export/json`);
      if (!response.ok) throw new Error('Failed to download JSON');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${latestExtraction.filename.replace('.pdf', '')}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download JSON file",
        variant: "destructive",
      });
    }
  };

  const handleGenerateReport = () => {
    if (!latestExtraction) return;
    generateReportMutation.mutate(latestExtraction.id);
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
        <div className="flex gap-2">
          <Button 
            onClick={handleGenerateReport} 
            variant="outline"
            disabled={generateReportMutation.isPending}
          >
            <FileText className="w-4 h-4 mr-2" />
            {generateReportMutation.isPending ? "Generating..." : "Generate AI Report"}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button data-testid="button-download-report">
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={handleDownloadCSV}>
                Download as CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleDownloadJSON}>
                Download as JSON
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <VisitCountChart visitCollectionCounts={latestExtraction.statistics?.visitCollectionCounts} />
        <NotationCountsTable notationCounts={latestExtraction.statistics?.notationCounts} />
      </div>

      <CollectionFrequencyChart collectionItemFrequency={latestExtraction.statistics?.collectionItemFrequency} />

      <AnalysisTabs
        periodAnalysis={latestExtraction.periodAnalysis}
        visitMapping={latestExtraction.visitMapping}
        statistics={latestExtraction.statistics}
      />

      <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>AI-Generated Analysis Report</DialogTitle>
            <DialogDescription>
              Based on the extracted clinical trial data
            </DialogDescription>
          </DialogHeader>
          <div className="prose prose-sm dark:prose-invert max-w-none">
            {generatedReport && (
              <div className="whitespace-pre-wrap">{generatedReport}</div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
