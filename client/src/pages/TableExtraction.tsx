import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { UploadZone } from "@/components/UploadZone";
import { DataTableViewer } from "@/components/DataTableViewer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface ExtractionResponse {
  id: string;
  status: string;
  message: string;
}

interface Extraction {
  id: string;
  status: "processing" | "success" | "failed";
  extractedData?: {
    headers: string[];
    rows: string[][];
  };
  errorMessage?: string;
}

export default function TableExtraction() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [extractionId, setExtractionId] = useState<string | null>(null);
  const { toast } = useToast();

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/extractions/upload', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Upload failed');
      }
      
      return response.json() as Promise<ExtractionResponse>;
    },
    onSuccess: (data) => {
      setExtractionId(data.id);
      toast({
        title: "Upload successful",
        description: "Processing your PDF...",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const { data: extraction, isLoading: isPolling } = useQuery<Extraction>({
    queryKey: ["/api/extractions", extractionId],
    enabled: !!extractionId,
    refetchInterval: (query) => {
      const data = query.state.data;
      return data?.status === "processing" ? 2000 : false;
    },
  });

  useEffect(() => {
    if (extraction?.status === "success") {
      toast({
        title: "Extraction complete!",
        description: `Successfully extracted ${extraction.extractedData?.rows.length || 0} rows`,
      });
    } else if (extraction?.status === "failed") {
      toast({
        title: "Extraction failed",
        description: extraction.errorMessage || "Unknown error occurred",
        variant: "destructive",
      });
    }
  }, [extraction?.status]);

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    setExtractionId(null);
  };

  const handleExtract = () => {
    if (!selectedFile) return;
    uploadMutation.mutate(selectedFile);
  };

  const handleDownload = () => {
    if (!extractionId) return;
    window.open(`/api/extractions/${extractionId}/export/csv`, '_blank');
  };

  const isProcessing = uploadMutation.isPending || extraction?.status === "processing";
  const extractedData = extraction?.extractedData;
  const dataForTable = extractedData ? extractedData.rows.map(row => {
    const obj: Record<string, string> = {};
    extractedData.headers.forEach((header, idx) => {
      obj[header] = row[idx] || '';
    });
    return obj;
  }) : null;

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
                <h3 className="font-semibold">
                  {isProcessing ? "Processing..." : "Ready to extract"}
                </h3>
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
                  <Progress value={undefined} data-testid="progress-extraction" className="animate-pulse" />
                  <p className="text-sm text-muted-foreground">
                    Extracting tables from {selectedFile.name}...
                  </p>
                </div>
              )}
              
              {extraction?.status === "failed" && (
                <div className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="w-4 h-4" />
                  <p className="text-sm">{extraction.errorMessage}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {dataForTable && extraction?.status === "success" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
            <CheckCircle2 className="w-5 h-5" />
            <p className="font-semibold">Extraction Complete!</p>
          </div>
          <DataTableViewer
            data={dataForTable}
            title="Extracted Visit Schedule"
            onDownload={handleDownload}
          />
        </div>
      )}
    </div>
  );
}
