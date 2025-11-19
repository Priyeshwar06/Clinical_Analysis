import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface CollectionFrequencyChartProps {
  collectionItemFrequency?: Record<string, number>;
}

export function CollectionFrequencyChart({ collectionItemFrequency }: CollectionFrequencyChartProps) {
  if (!collectionItemFrequency || Object.keys(collectionItemFrequency).length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Collection Item Frequency</CardTitle>
          <CardDescription>No collection frequency data available</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const data = Object.entries(collectionItemFrequency)
    .map(([item, count]) => ({
      item: item.length > 30 ? item.substring(0, 30) + '...' : item,
      fullItem: item,
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Collection Item Frequency</CardTitle>
        <CardDescription>Top 15 most frequently collected items</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={500}>
          <BarChart data={data} layout="horizontal" margin={{ top: 20, right: 30, left: 150, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis 
              type="category" 
              dataKey="item" 
              width={140}
            />
            <Tooltip content={({ active, payload }) => {
              if (active && payload && payload.length) {
                return (
                  <div className="bg-background border rounded-lg p-3 shadow-lg">
                    <p className="font-semibold">{payload[0].payload.fullItem}</p>
                    <p className="text-sm text-muted-foreground">
                      Count: {payload[0].value}
                    </p>
                  </div>
                );
              }
              return null;
            }} />
            <Bar dataKey="count" fill="hsl(var(--chart-2))" radius={[0, 8, 8, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
