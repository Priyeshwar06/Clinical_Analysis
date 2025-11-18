import { FileText, CheckCircle, Clock } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { RecentExtractionsTable } from "@/components/RecentExtractionsTable";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";

//todo: remove mock functionality
const mockExtractions = [
  {
    id: '1',
    filename: 'Protocol_Phase2_2024.pdf',
    date: '2024-01-15 14:30',
    status: 'success' as const,
    rowsExtracted: 142,
  },
  {
    id: '2',
    filename: 'Visit_Schedule_V3.pdf',
    date: '2024-01-15 11:20',
    status: 'success' as const,
    rowsExtracted: 89,
  },
  {
    id: '3',
    filename: 'Trial_Document_Draft.pdf',
    date: '2024-01-15 09:45',
    status: 'processing' as const,
  },
  {
    id: '4',
    filename: 'Assessment_Matrix.pdf',
    date: '2024-01-14 16:10',
    status: 'success' as const,
    rowsExtracted: 67,
  },
  {
    id: '5',
    filename: 'Screening_Protocol.pdf',
    date: '2024-01-14 10:05',
    status: 'failed' as const,
  },
];

export default function Home() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold" data-testid="text-page-title">Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Overview of your clinical trial PDF extractions
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard
          title="Total Extractions"
          value={42}
          description="PDFs processed this month"
          icon={FileText}
          trend={{ value: "12% from last month", isPositive: true }}
        />
        <StatCard
          title="Success Rate"
          value="95.2%"
          description="Extraction accuracy"
          icon={CheckCircle}
        />
        <StatCard
          title="Recent Activity"
          value={7}
          description="Extractions in last 24h"
          icon={Clock}
        />
      </div>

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

      <RecentExtractionsTable extractions={mockExtractions} />
    </div>
  );
}
