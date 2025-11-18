import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Eye, Download } from "lucide-react";

interface Extraction {
  id: string;
  filename: string;
  date: string;
  status: "success" | "processing" | "failed";
  rowsExtracted?: number;
}

interface RecentExtractionsTableProps {
  extractions: Extraction[];
}

export function RecentExtractionsTable({ extractions }: RecentExtractionsTableProps) {
  const getStatusVariant = (status: Extraction["status"]) => {
    switch (status) {
      case "success":
        return "default";
      case "processing":
        return "secondary";
      case "failed":
        return "destructive";
    }
  };

  return (
    <Card data-testid="card-recent-extractions">
      <CardHeader>
        <CardTitle>Recent Extractions</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Filename</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Rows</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {extractions.map((extraction) => (
              <TableRow key={extraction.id} data-testid={`row-extraction-${extraction.id}`}>
                <TableCell className="font-medium">{extraction.filename}</TableCell>
                <TableCell className="text-muted-foreground">{extraction.date}</TableCell>
                <TableCell>
                  <Badge variant={getStatusVariant(extraction.status)}>
                    {extraction.status}
                  </Badge>
                </TableCell>
                <TableCell>{extraction.rowsExtracted || "-"}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      data-testid={`button-view-${extraction.id}`}
                      onClick={() => console.log('View', extraction.id)}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    {extraction.status === "success" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        data-testid={`button-download-${extraction.id}`}
                        onClick={() => console.log('Download', extraction.id)}
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
