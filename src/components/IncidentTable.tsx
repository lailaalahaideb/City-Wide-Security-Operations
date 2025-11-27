import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useTrafficData } from "@/contexts/TrafficDataContext";
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";
import IncidentDetailsDialog from "@/components/IncidentDetailsDialog";

interface Incident {
  id: string;
  timestamp: string;
  type: string;
  severity: "critical" | "high" | "medium" | "low";
  source: string;
  destination: string;
  status: "investigating" | "resolved" | "open";
  details: string;
}


const severityColors = {
  critical: "destructive",
  high: "warning",
  medium: "default",
  low: "secondary",
};

const statusColors = {
  investigating: "warning",
  open: "destructive",
  resolved: "success",
};

export default function IncidentTable() {
  const { trafficData } = useTrafficData();
  const incidents = trafficData.incidents;
  const [selectedIncident, setSelectedIncident] = useState<any>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="border-b border-border p-4">
        <h3 className="text-lg font-semibold text-card-foreground">Incident Log</h3>
        <p className="text-sm text-muted-foreground">Recent security incidents and responses</p>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-muted-foreground">Incident ID</TableHead>
              <TableHead className="text-muted-foreground">Timestamp</TableHead>
              <TableHead className="text-muted-foreground">Type</TableHead>
              <TableHead className="text-muted-foreground">Severity</TableHead>
              <TableHead className="text-muted-foreground">Source IP</TableHead>
              <TableHead className="text-muted-foreground">Target</TableHead>
              <TableHead className="text-muted-foreground">Status</TableHead>
              <TableHead className="text-muted-foreground">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {incidents.map((incident) => (
              <TableRow key={incident.id} className="border-border">
                <TableCell className="font-mono text-sm text-primary">{incident.id}</TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{new Date(incident.timestamp).toLocaleString()}</TableCell>
                <TableCell className="text-card-foreground">{incident.type}</TableCell>
                <TableCell>
                  <Badge variant={severityColors[incident.severity] as any}>
                    {incident.severity}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{incident.source}</TableCell>
                <TableCell className="text-sm text-card-foreground">{incident.destination}</TableCell>
                <TableCell>
                  <Badge variant={statusColors[incident.status] as any}>
                    {incident.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => {
                      setSelectedIncident(incident);
                      setDialogOpen(true);
                    }}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <IncidentDetailsDialog
        incident={selectedIncident}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />
    </div>
  );
}
