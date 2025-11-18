import { FileText, CheckCircle, Clock } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { RecentExtractionsTable } from "@/components/RecentExtractionsTable";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";

interface Extraction {
  id: string;
  filename: string;
  uploadedAt: string;
  status: "success" | "processing" | "failed";
  rowsExtracted?: number;
}

export default function Home() {
  const { data: extractions, isLoading } = useQuery<Extraction[]>({
    queryKey: ["/api/extractions"],
  });

  const successfulExtractions = extractions?.filter(e => e.status === "success") || [];
  const recentExtractions = extractions?.slice(0, 5).map(e => ({
    id: e.id,
    filename: e.filename,
    date: new Date(e.uploadedAt).toLocaleString(),
    status: e.status,
    rowsExtracted: e.rowsExtracted,
  })) || [];

  const totalExtractions = extractions?.length || 0;
  const successRate = totalExtractions > 0 
    ? ((successfulExtractions.length / totalExtractions) * 100).toFixed(1) + '%'
    : '0%';
  
  const last24h = extractions?.filter(e => {
    const uploadDate = new Date(e.uploadedAt);
    const now = new Date();
    const diff = now.getTime() - uploadDate.getTime();
    return diff < 24 * 60 * 60 * 1000;
  }).length || 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold" data-testid="text-page-title">Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Overview of your clinical trial PDF extractions
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <Card key={i}>
              <CardHeader className="space-y-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <StatCard
            title="Total Extractions"
            value={totalExtractions}
            description="All PDF extractions"
            icon={FileText}
          />
          <StatCard
            title="Success Rate"
            value={successRate}
            description="Extraction accuracy"
            icon={CheckCircle}
          />
          <StatCard
            title="Recent Activity"
            value={last24h}
            description="Extractions in last 24h"
            icon={Clock}
          />
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          <Link href="/extract">
            <Button data-testid="button-new-extraction">
              <FileText className="w-4 h-4 mr-2" />
              New Extraction
            </Button>
          </Link>
          <Link href="/analysis">
            <Button variant="outline" data-testid="button-view-analysis">
              View Analysis
            </Button>
          </Link>
        </CardContent>
      </Card>

      {isLoading ? (
        <Card>
          <CardHeader>
            <CardTitle>Recent Extractions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : (
        <RecentExtractionsTable extractions={recentExtractions} />
      )}
    </div>
  );
}
