import { useState } from "react";
import { UploadZone } from "@/components/UploadZone";
import { DataTableViewer } from "@/components/DataTableViewer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";

//todo: remove mock functionality
const mockExtractedData = [
  { Visit: 'V1', Period: 'Screening', Day: 'Day -28', Assessment: 'ICF', Status: 'Complete' },
  { Visit: 'V2', Period: 'Screening', Day: 'Day -14', Assessment: 'Physical Exam', Status: 'Complete' },
  { Visit: 'V3', Period: 'Induction', Day: 'Day 0', Assessment: 'Randomization', Status: 'Pending' },
  { Visit: 'V4', Period: 'Induction', Day: 'Day 14', Assessment: 'Lab Tests', Status: 'Scheduled' },
  { Visit: 'V5', Period: 'Maintenance', Day: 'Day 28', Assessment: 'Follow-up', Status: 'Scheduled' },
  { Visit: 'V6', Period: 'Maintenance', Day: 'Day 42', Assessment: 'ECG', Status: 'Scheduled' },
  { Visit: 'V7', Period: 'Maintenance', Day: 'Day 56', Assessment: 'Lab Tests', Status: 'Scheduled' },
];

export default function TableExtraction() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [extractedData, setExtractedData] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    setExtractedData(null);
    setError(null);
    setProgress(0);
  };

  const handleExtract = () => {
    if (!selectedFile) return;

    setIsProcessing(true);
    setError(null);
    
    //todo: remove mock functionality - replace with actual API call
    let currentProgress = 0;
    const interval = setInterval(() => {
      currentProgress += 10;
      setProgress(currentProgress);
      
      if (currentProgress >= 100) {
        clearInterval(interval);
        setIsProcessing(false);
        setExtractedData(mockExtractedData);
      }
    }, 300);
  };

  const handleDownload = () => {
    console.log('Download CSV');
    //todo: remove mock functionality - implement actual download
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold" data-testid="text-page-title">Table Extraction</h1>
        <p className="text-muted-foreground mt-2">
          Upload a clinical trial PDF to extract table data
        </p>
      </div>

      <UploadZone onFileSelect={handleFileSelect} />

      {selectedFile && !extractedData && (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Ready to extract</h3>
                <Button
                  onClick={handleExtract}
                  disabled={isProcessing}
                  data-testid="button-extract"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    'Start Extraction'
                  )}
                </Button>
              </div>
              
              {isProcessing && (
                <div className="space-y-2">
                  <Progress value={progress} data-testid="progress-extraction" />
                  <p className="text-sm text-muted-foreground">
                    Extracting tables from {selectedFile.name}... {progress}%
                  </p>
                </div>
              )}
              
              {error && (
                <div className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="w-4 h-4" />
                  <p className="text-sm">{error}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {extractedData && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
            <CheckCircle2 className="w-5 h-5" />
            <p className="font-semibold">Extraction Complete!</p>
          </div>
          <DataTableViewer
            data={extractedData}
            title="Extracted Visit Schedule"
            onDownload={handleDownload}
          />
        </div>
      )}
    </div>
  );
}
