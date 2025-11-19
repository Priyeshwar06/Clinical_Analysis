import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface NotationCountsTableProps {
  notationCounts?: Record<string, number>;
}

export function NotationCountsTable({ notationCounts }: NotationCountsTableProps) {
  if (!notationCounts || Object.keys(notationCounts).length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Notation Counts</CardTitle>
          <CardDescription>No notation data available</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const sortedNotations = Object.entries(notationCounts)
    .map(([notation, count]) => ({ notation, count }))
    .sort((a, b) => b.count - a.count);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notation Counts</CardTitle>
        <CardDescription>Frequency of different notations in the schedule</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Notation</TableHead>
              <TableHead className="text-right">Count</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedNotations.map(({ notation, count }) => (
              <TableRow key={notation}>
                <TableCell className="font-medium">{notation}</TableCell>
                <TableCell className="text-right">{count}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
