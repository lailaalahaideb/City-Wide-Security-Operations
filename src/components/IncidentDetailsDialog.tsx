import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, Clock, AlertCircle } from "lucide-react";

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

interface IncidentDetailsDialogProps {
  incident: Incident | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function IncidentDetailsDialog({
  incident,
  open,
  onOpenChange,
}: IncidentDetailsDialogProps) {
  if (!incident) return null;

  const getSeverityConfig = (severity: string) => {
    switch (severity) {
      case "critical":
        return { variant: "destructive" as const, color: "text-destructive" };
      case "high":
        return { variant: "default" as const, color: "text-warning" };
      case "medium":
        return { variant: "secondary" as const, color: "text-chart-3" };
      default:
        return { variant: "outline" as const, color: "text-muted-foreground" };
    }
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case "open":
        return { variant: "destructive" as const, icon: AlertCircle, color: "text-destructive" };
      case "investigating":
        return { variant: "default" as const, icon: Clock, color: "text-warning" };
      case "resolved":
        return { variant: "outline" as const, icon: CheckCircle2, color: "text-success" };
      default:
        return { variant: "secondary" as const, icon: AlertCircle, color: "text-muted-foreground" };
    }
  };

  const severityConfig = getSeverityConfig(incident.severity);
  const statusConfig = getStatusConfig(incident.status);
  const StatusIcon = statusConfig.icon;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 flex-wrap">
            <span className="font-mono text-primary">{incident.id}</span>
            <Badge variant={severityConfig.variant}>{incident.severity}</Badge>
            <Badge variant={statusConfig.variant}>
              <StatusIcon className="h-3 w-3 mr-1" />
              {incident.status}
            </Badge>
          </DialogTitle>
          <DialogDescription>{incident.type}</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div>
            <h4 className="text-sm font-semibold text-foreground mb-2">Description</h4>
            <p className="text-sm text-muted-foreground">{incident.details}</p>
          </div>

          <Separator />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-2">Source IP</h4>
              <p className="font-mono text-sm text-foreground bg-muted px-3 py-2 rounded">
                {incident.source}
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-foreground mb-2">Destination</h4>
              <p className="font-mono text-sm text-foreground bg-muted px-3 py-2 rounded">
                {incident.destination}
              </p>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground mb-2">Timestamp</h4>
            <p className="font-mono text-sm text-foreground bg-muted px-3 py-2 rounded inline-block">
              {new Date(incident.timestamp).toLocaleString('en-US', {
                dateStyle: 'medium',
                timeStyle: 'long'
              })}
            </p>
          </div>

          <Separator />

          <div>
            <h4 className="text-sm font-semibold text-foreground mb-3">Incident Timeline</h4>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="mt-1 h-2 w-2 rounded-full bg-destructive" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">Incident Detected</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(incident.timestamp).toLocaleString()}
                  </p>
                </div>
              </div>
              {incident.status === "investigating" || incident.status === "resolved" ? (
                <div className="flex items-start gap-3">
                  <div className="mt-1 h-2 w-2 rounded-full bg-warning" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">Investigation Started</p>
                    <p className="text-xs text-muted-foreground">Security team notified</p>
                  </div>
                </div>
              ) : null}
              {incident.status === "resolved" ? (
                <div className="flex items-start gap-3">
                  <div className="mt-1 h-2 w-2 rounded-full bg-success" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">Incident Resolved</p>
                    <p className="text-xs text-muted-foreground">Threat mitigated successfully</p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
