import { AlertTriangle, Shield, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { useTrafficData } from "@/contexts/TrafficDataContext";
import { cn } from "@/lib/utils";

interface Threat {
  id: string;
  type: string;
  severity: "critical" | "high" | "medium" | "low";
  source: string;
  target: string;
  time: string;
  description: string;
  anomalyScore: number;
}

const severityConfig = {
  critical: { color: "bg-destructive text-destructive-foreground", icon: AlertTriangle },
  high: { color: "bg-warning text-warning-foreground", icon: AlertCircle },
  medium: { color: "bg-primary/20 text-primary", icon: Shield },
  low: { color: "bg-muted text-muted-foreground", icon: Shield },
};

const getScoreColor = (score: number) => {
  if (score >= 90) return "text-destructive";
  if (score >= 70) return "text-warning";
  if (score >= 40) return "text-chart-3";
  return "text-success";
};

const getScoreBg = (score: number) => {
  if (score >= 90) return "bg-destructive";
  if (score >= 70) return "bg-warning";
  if (score >= 40) return "bg-chart-3";
  return "bg-success";
};

export default function ThreatFeed() {
  const { trafficData } = useTrafficData();
  const threats = trafficData.threats;

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="border-b border-border p-4">
        <h3 className="text-lg font-semibold text-card-foreground">Live Threat Feed</h3>
        <p className="text-sm text-muted-foreground">Real-time intrusion alerts</p>
      </div>

      <ScrollArea className="h-[600px]">
        <div className="space-y-2 p-4">
          {threats.map((threat, index) => {
            const config = severityConfig[threat.severity];
            const Icon = config.icon;

            return (
              <div
                key={threat.id}
                className="animate-slide-up rounded-lg border border-border bg-secondary/50 p-4 transition-all hover:bg-secondary"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    <div className={`mt-1 rounded-lg p-2 ${config.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-semibold text-card-foreground">{threat.type}</h4>
                        <Badge variant="outline" className={config.color}>
                          {threat.severity.toUpperCase()}
                        </Badge>
                        <div className="flex items-center gap-1.5">
                          <div className={cn("flex items-center gap-1 px-2 py-0.5 rounded-full bg-background/50", getScoreColor(threat.anomalyScore))}>
                            <span className="text-xs font-semibold">{threat.anomalyScore}</span>
                          </div>
                        </div>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{threat.description}</p>
                      <div className="mt-2 space-y-1.5">
                        <div className="font-mono text-xs text-muted-foreground">
                          <p>Source: <span className="text-primary">{threat.source}</span></p>
                          <p>Target: <span className="text-destructive">{threat.target}</span></p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground whitespace-nowrap">Anomaly:</span>
                          <Progress value={threat.anomalyScore} className="h-1.5" />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-xs text-muted-foreground">{threat.time}</span>
                    <div className={cn("text-lg font-bold tabular-nums", getScoreColor(threat.anomalyScore))}>
                      {threat.anomalyScore}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
