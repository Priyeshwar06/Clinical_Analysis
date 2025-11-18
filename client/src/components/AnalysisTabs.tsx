import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, Calendar, Table } from "lucide-react";

interface AnalysisTabsProps {
  periodAnalysis?: Record<string, string[]>;
  visitMapping?: Record<string, { visits: string[]; count: number }>;
  statistics?: Record<string, any>;
}

export function AnalysisTabs({ periodAnalysis, visitMapping, statistics }: AnalysisTabsProps) {
  return (
    <Tabs defaultValue="period" className="w-full" data-testid="tabs-analysis">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="period" data-testid="tab-period">
          <Calendar className="w-4 h-4 mr-2" />
          Period Analysis
        </TabsTrigger>
        <TabsTrigger value="visit" data-testid="tab-visit">
          <Table className="w-4 h-4 mr-2" />
          Visit Mapping
        </TabsTrigger>
        <TabsTrigger value="stats" data-testid="tab-stats">
          <BarChart3 className="w-4 h-4 mr-2" />
          Statistics
        </TabsTrigger>
      </TabsList>

      <TabsContent value="period" className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Period to Visit Mapping</CardTitle>
          </CardHeader>
          <CardContent>
            {periodAnalysis ? (
              <div className="space-y-4">
                {Object.entries(periodAnalysis).map(([period, visits]) => (
                  <div key={period} className="border-b pb-4 last:border-0">
                    <h4 className="font-semibold mb-2">{period}</h4>
                    <div className="flex flex-wrap gap-2">
                      {visits.map((visit, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1 bg-secondary text-secondary-foreground rounded-md text-sm"
                        >
                          {visit}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">No period analysis data available</p>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="visit" className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Visit Assessment Mapping</CardTitle>
          </CardHeader>
          <CardContent>
            {visitMapping ? (
              <div className="space-y-4">
                {Object.entries(visitMapping).map(([assessment, data]) => (
                  <div key={assessment} className="border-b pb-4 last:border-0">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold">{assessment}</h4>
                      <span className="text-sm text-muted-foreground">
                        {data.count} visits
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {data.visits.map((visit, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 bg-accent text-accent-foreground rounded text-xs"
                        >
                          {visit}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">No visit mapping data available</p>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="stats" className="mt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Total Visits</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{statistics?.totalVisits || 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Total Periods</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{statistics?.totalPeriods || 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Total Assessments</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{statistics?.totalAssessments || 0}</p>
            </CardContent>
          </Card>
        </div>
      </TabsContent>
    </Tabs>
  );
}
