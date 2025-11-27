import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTrafficData } from "@/contexts/TrafficDataContext";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export default function ThreatHeatmap() {
  const { trafficData } = useTrafficData();
  
  // Get top 25 heatmap entries for visualization
  const heatmapData = trafficData.heatmapData.slice(0, 25);
  
  // Calculate max count for normalization
  const maxCount = Math.max(...heatmapData.map(d => d.count));
  
  const getIntensityColor = (count: number, severity: string) => {
    const intensity = count / maxCount;
    
    if (severity === 'critical') {
      if (intensity > 0.7) return "bg-destructive";
      if (intensity > 0.4) return "bg-destructive/70";
      return "bg-destructive/40";
    }
    if (severity === 'high') {
      if (intensity > 0.7) return "bg-warning";
      if (intensity > 0.4) return "bg-warning/70";
      return "bg-warning/40";
    }
    if (intensity > 0.7) return "bg-chart-3";
    if (intensity > 0.4) return "bg-chart-3/70";
    return "bg-chart-3/40";
  };
  
  const getCellSize = (count: number) => {
    const intensity = count / maxCount;
    if (intensity > 0.7) return "h-16 w-16";
    if (intensity > 0.4) return "h-12 w-12";
    return "h-10 w-10";
  };

  return (
    <Card className="p-6 bg-card border-border">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-card-foreground">Threat Heatmap</h3>
        <p className="text-sm text-muted-foreground">IP-Port attack concentration map</p>
      </div>

      <div className="flex flex-wrap gap-2 justify-center">
        <TooltipProvider>
          {heatmapData.map((entry, index) => (
            <Tooltip key={index}>
              <TooltipTrigger>
                <div
                  className={cn(
                    "rounded-lg transition-all hover:scale-110 cursor-pointer flex items-center justify-center",
                    getIntensityColor(entry.count, entry.severity),
                    getCellSize(entry.count)
                  )}
                  style={{
                    animationDelay: `${index * 30}ms`
                  }}
                >
                  <span className="text-xs font-bold text-white opacity-90">
                    {entry.count}
                  </span>
                </div>
              </TooltipTrigger>
              <TooltipContent className="bg-popover border-border">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={
                      entry.severity === 'critical' ? 'bg-destructive text-destructive-foreground' :
                      entry.severity === 'high' ? 'bg-warning text-warning-foreground' :
                      'bg-chart-3/20 text-chart-3'
                    }>
                      {entry.severity.toUpperCase()}
                    </Badge>
                    <span className="font-semibold text-sm">Score: {entry.avgScore}</span>
                  </div>
                  <p className="font-mono text-xs text-muted-foreground">
                    {entry.sourceIP} → Port {entry.targetPort}
                  </p>
                  <p className="text-xs">
                    <span className="font-semibold">{entry.count}</span> attacks detected
                  </p>
                </div>
              </TooltipContent>
            </Tooltip>
          ))}
        </TooltipProvider>
      </div>

      <div className="mt-6 flex items-center justify-center gap-6">
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded bg-destructive/40"></div>
          <span className="text-xs text-muted-foreground">Low</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded bg-destructive/70"></div>
          <span className="text-xs text-muted-foreground">Medium</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded bg-destructive"></div>
          <span className="text-xs text-muted-foreground">High</span>
        </div>
      </div>
    </Card>
  );
}
