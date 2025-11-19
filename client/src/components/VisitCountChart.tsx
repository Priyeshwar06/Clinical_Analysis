import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface VisitCountChartProps {
  visitCollectionCounts?: Record<string, number>;
}

export function VisitCountChart({ visitCollectionCounts }: VisitCountChartProps) {
  if (!visitCollectionCounts || Object.keys(visitCollectionCounts).length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Visit Collection Count</CardTitle>
          <CardDescription>No visit data available</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const data = Object.entries(visitCollectionCounts)
    .map(([visit, count]) => ({
      visit,
      count,
    }))
    .sort((a, b) => b.count - a.count);

  const COLORS = [
    'hsl(var(--chart-1))',
    'hsl(var(--chart-2))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-4))',
    'hsl(var(--chart-5))',
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Visit Collection Count</CardTitle>
        <CardDescription>Total number of collections per visit (descending order)</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="visit" 
              angle={-45}
              textAnchor="end"
              height={100}
              interval={0}
            />
            <YAxis label={{ value: 'Number of Collections', angle: -90, position: 'insideLeft' }} />
            <Tooltip />
            <Bar dataKey="count" radius={[8, 8, 0, 0]}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
