import { useState, useMemo } from "react";
import { useTrafficData } from "@/contexts/TrafficDataContext";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Shield } from "lucide-react";

interface CityZone {
  id: string;
  name: string;
  x: number;
  y: number;
  threats: number;
  severity: "critical" | "high" | "medium" | "low";
  attacks: string[];
}

const SEVERITY_CONFIG = {
  critical: { color: "hsl(var(--destructive))", badge: "destructive", label: "Critical", bgClass: "bg-destructive" },
  high: { color: "hsl(var(--warning))", badge: "default", label: "High Risk", bgClass: "bg-warning" },
  medium: { color: "hsl(var(--chart-3))", badge: "secondary", label: "Medium Risk", bgClass: "bg-chart-3" },
  low: { color: "hsl(var(--success))", badge: "secondary", label: "Low Risk", bgClass: "bg-success" }
} as const;

const ZoneListCard = ({ severity, zones, onSelectZone }: { 
  severity: keyof typeof SEVERITY_CONFIG; 
  zones: CityZone[]; 
  onSelectZone: (zone: CityZone) => void;
}) => {
  const config = SEVERITY_CONFIG[severity];
  const filteredZones = zones.filter(z => z.severity === severity);
  
  return (
    <Card className="p-4 bg-card border-border">
      <div className="flex items-center gap-2 mb-4">
        <div className={`h-3 w-3 rounded-full ${config.bgClass}`}></div>
        <h4 className="font-semibold text-foreground">{config.label} Zones</h4>
      </div>
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {filteredZones.length > 0 ? filteredZones.map(zone => (
          <div
            key={zone.id}
            className={`p-3 rounded-lg bg-background/50 border border-${severity === 'critical' ? 'destructive' : severity === 'high' ? 'warning' : severity === 'medium' ? 'chart-3' : 'success'}/20 cursor-pointer hover:bg-${severity === 'critical' ? 'destructive' : severity === 'high' ? 'warning' : severity === 'medium' ? 'chart-3' : 'success'}/10 transition-colors`}
            onClick={() => onSelectZone(zone)}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium text-foreground">{zone.name}</span>
              <Badge variant={config.badge as any} className="text-xs">{zone.threats}</Badge>
            </div>
            <div className="flex flex-wrap gap-1">
              {zone.attacks.slice(0, 2).map(attack => (
                <span key={attack} className="text-xs text-muted-foreground">{attack}</span>
              ))}
              {zone.attacks.length > 2 && (
                <span className="text-xs text-muted-foreground">+{zone.attacks.length - 2}</span>
              )}
            </div>
          </div>
        )) : (
          <p className="text-sm text-muted-foreground text-center py-4">No {severity} zones</p>
        )}
      </div>
    </Card>
  );
};

export default function SecurityMap() {
  const { trafficData } = useTrafficData();
  const [selectedZone, setSelectedZone] = useState<CityZone | null>(null);

  const cityZones: CityZone[] = useMemo(() => {
    const zoneNames = [
      "Downtown Core", "Financial District", "Industrial Park", "Residential North",
      "Tech Hub", "Port Authority", "Medical Center", "University Campus",
      "Transit Center", "Government Plaza", "Utilities Zone", "Commercial District",
      "Research Park", "Airport Zone", "Waterfront", "Smart Grid Station"
    ];

    return zoneNames.map((name, idx) => {
      const zoneThreats = trafficData.threats.filter((_, i) => i % zoneNames.length === idx);
      const threatCount = zoneThreats.length;
      const attacks = [...new Set(zoneThreats.map(t => t.type))];
      
      let severity: keyof typeof SEVERITY_CONFIG = "low";
      if (threatCount > 15) severity = "critical";
      else if (threatCount > 10) severity = "high";
      else if (threatCount > 5) severity = "medium";

      return {
        id: `zone-${idx}`,
        name,
        x: (idx % 4) * 25,
        y: Math.floor(idx / 4) * 25,
        threats: threatCount,
        severity,
        attacks
      };
    });
  }, [trafficData]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-bold text-foreground">Security Map</h3>
            <p className="text-muted-foreground">City-wide threat distribution and zone status</p>
          </div>
          <div className="flex gap-4">
            {Object.entries(SEVERITY_CONFIG).map(([key, config]) => (
              <div key={key} className="flex items-center gap-2">
                <div className={`h-3 w-3 rounded-full ${config.bgClass}`}></div>
                <span className="text-sm text-muted-foreground">{config.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card className="p-6 bg-card border-border">
              <div className="relative w-full aspect-square bg-background/50 rounded-lg border border-border/50 overflow-hidden">
                <svg className="w-full h-full" viewBox="0 0 100 100">
                  {[0, 25, 50, 75, 100].map((pos) => (
                    <g key={pos}>
                      <line x1={pos} y1="0" x2={pos} y2="100" stroke="hsl(var(--border))" strokeWidth="0.2" opacity="0.3" />
                      <line x1="0" y1={pos} x2="100" y2={pos} stroke="hsl(var(--border))" strokeWidth="0.2" opacity="0.3" />
                    </g>
                  ))}

                  {cityZones.map((zone) => (
                    <g key={zone.id} className="cursor-pointer transition-all hover:opacity-80" onClick={() => setSelectedZone(zone)}>
                      <rect
                        x={zone.x} y={zone.y} width="24" height="24"
                        fill={SEVERITY_CONFIG[zone.severity].color}
                        opacity={selectedZone?.id === zone.id ? 0.8 : 0.4}
                        stroke={selectedZone?.id === zone.id ? "hsl(var(--primary))" : "hsl(var(--border))"}
                        strokeWidth={selectedZone?.id === zone.id ? 0.5 : 0.2}
                        rx="1"
                      />
                      {zone.threats > 0 && (
                        <>
                          <circle
                            cx={zone.x + 12} cy={zone.y + 12}
                            r={Math.min(8, 2 + zone.threats / 3)}
                            fill={SEVERITY_CONFIG[zone.severity].color}
                            opacity="0.6"
                            className="animate-pulse"
                          />
                          <text x={zone.x + 12} y={zone.y + 13} textAnchor="middle" fontSize="3" fill="hsl(var(--foreground))" fontWeight="bold">
                            {zone.threats}
                          </text>
                        </>
                      )}
                    </g>
                  ))}
                </svg>
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            {selectedZone ? (
              <Card className="p-6 bg-card border-border">
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-semibold text-foreground">{selectedZone.name}</h4>
                      <p className="text-sm text-muted-foreground">Zone ID: {selectedZone.id}</p>
                    </div>
                    <Badge variant={SEVERITY_CONFIG[selectedZone.severity].badge as any}>
                      {selectedZone.severity}
                    </Badge>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-background/50">
                      <AlertTriangle className="h-5 w-5 text-warning" />
                      <div>
                        <p className="text-sm font-medium text-foreground">{selectedZone.threats} Active Threats</p>
                        <p className="text-xs text-muted-foreground">Detected in last 24h</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-sm font-medium text-foreground">Attack Types</p>
                      <div className="flex flex-wrap gap-2">
                        {selectedZone.attacks.map((attack) => (
                          <Badge key={attack} variant="outline" className="text-xs">{attack}</Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            ) : (
              <Card className="p-6 bg-card border-border">
                <div className="text-center space-y-3 py-8">
                  <Shield className="h-12 w-12 text-muted-foreground mx-auto" />
                  <p className="text-sm text-muted-foreground">Select a zone on the map to view details</p>
                </div>
              </Card>
            )}

            <Card className="p-6 bg-card border-border">
              <h4 className="font-semibold text-foreground mb-4">City Overview</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Total Zones</span>
                  <span className="font-mono font-semibold text-foreground">{cityZones.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Active Threats</span>
                  <span className="font-mono font-semibold text-warning">{trafficData.threats.length}</span>
                </div>
                {(["critical", "low"] as const).map(severity => (
                  <div key={severity} className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      {severity === "critical" ? "Critical" : "Secure"} Zones
                    </span>
                    <span className={`font-mono font-semibold text-${severity === "critical" ? "destructive" : "success"}`}>
                      {cityZones.filter(z => z.severity === severity).length}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {(["critical", "high", "medium", "low"] as const).map(severity => (
            <ZoneListCard key={severity} severity={severity} zones={cityZones} onSelectZone={setSelectedZone} />
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
