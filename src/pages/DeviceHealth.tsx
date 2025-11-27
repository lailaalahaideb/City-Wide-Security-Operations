import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useTrafficData } from "@/contexts/TrafficDataContext";
import { Server, Wifi, WifiOff, Activity, AlertTriangle, CheckCircle2 } from "lucide-react";

interface Device {
  id: string;
  name: string;
  type: string;
  status: "online" | "offline" | "warning";
  location: string;
  uptime: number;
  cpuUsage: number;
  memoryUsage: number;
  lastSeen: string;
  threats: number;
}

export default function DeviceHealth() {
  const { trafficData } = useTrafficData();

  // Generate devices based on traffic data
  const devices: Device[] = [
    {
      id: "dev-001",
      name: "Gateway Router A1",
      type: "Network Gateway",
      status: "online",
      location: "Downtown Core",
      uptime: 99.8,
      cpuUsage: 45,
      memoryUsage: 62,
      lastSeen: new Date().toISOString(),
      threats: Math.floor(trafficData.threats.length * 0.15),
    },
    {
      id: "dev-002",
      name: "IIoT Sensor Grid B",
      type: "Sensor Array",
      status: "online",
      location: "Industrial Park",
      uptime: 98.5,
      cpuUsage: 32,
      memoryUsage: 48,
      lastSeen: new Date(Date.now() - 2000).toISOString(),
      threats: Math.floor(trafficData.threats.length * 0.08),
    },
    {
      id: "dev-003",
      name: "SCADA Controller C3",
      type: "Industrial Control",
      status: "warning",
      location: "Utilities Zone",
      uptime: 94.2,
      cpuUsage: 78,
      memoryUsage: 85,
      lastSeen: new Date(Date.now() - 30000).toISOString(),
      threats: Math.floor(trafficData.threats.length * 0.25),
    },
    {
      id: "dev-004",
      name: "Smart Grid Hub D1",
      type: "Power Distribution",
      status: "online",
      location: "Smart Grid Station",
      uptime: 99.9,
      cpuUsage: 28,
      memoryUsage: 41,
      lastSeen: new Date(Date.now() - 1000).toISOString(),
      threats: Math.floor(trafficData.threats.length * 0.05),
    },
    {
      id: "dev-005",
      name: "Transit System E2",
      type: "Transportation",
      status: "online",
      location: "Transit Center",
      uptime: 97.3,
      cpuUsage: 55,
      memoryUsage: 68,
      lastSeen: new Date(Date.now() - 5000).toISOString(),
      threats: Math.floor(trafficData.threats.length * 0.12),
    },
    {
      id: "dev-006",
      name: "Water System F4",
      type: "Utility Control",
      status: "offline",
      location: "Waterfront",
      uptime: 88.1,
      cpuUsage: 0,
      memoryUsage: 0,
      lastSeen: new Date(Date.now() - 300000).toISOString(),
      threats: 0,
    },
    {
      id: "dev-007",
      name: "Traffic Control G5",
      type: "Smart Traffic",
      status: "online",
      location: "Government Plaza",
      uptime: 99.2,
      cpuUsage: 42,
      memoryUsage: 56,
      lastSeen: new Date(Date.now() - 3000).toISOString(),
      threats: Math.floor(trafficData.threats.length * 0.09),
    },
    {
      id: "dev-008",
      name: "Security Camera Array H",
      type: "Surveillance",
      status: "online",
      location: "Financial District",
      uptime: 96.8,
      cpuUsage: 38,
      memoryUsage: 52,
      lastSeen: new Date(Date.now() - 1500).toISOString(),
      threats: Math.floor(trafficData.threats.length * 0.06),
    },
  ];

  const onlineCount = devices.filter((d) => d.status === "online").length;
  const warningCount = devices.filter((d) => d.status === "warning").length;
  const offlineCount = devices.filter((d) => d.status === "offline").length;

  const getStatusConfig = (status: string) => {
    switch (status) {
      case "online":
        return { icon: Wifi, color: "text-success", badge: "success", bg: "bg-success/10" };
      case "warning":
        return { icon: AlertTriangle, color: "text-warning", badge: "warning", bg: "bg-warning/10" };
      case "offline":
        return { icon: WifiOff, color: "text-destructive", badge: "destructive", bg: "bg-destructive/10" };
      default:
        return { icon: Wifi, color: "text-muted-foreground", badge: "secondary", bg: "bg-muted" };
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h3 className="text-2xl font-bold text-foreground">Device Health Dashboard</h3>
          <p className="text-muted-foreground">Monitor IoT infrastructure and sensor networks</p>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4 bg-card border-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Server className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Devices</p>
                <p className="text-2xl font-bold text-foreground">{devices.length}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 bg-card border-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-success/10">
                <CheckCircle2 className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Online</p>
                <p className="text-2xl font-bold text-success">{onlineCount}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 bg-card border-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-warning/10">
                <AlertTriangle className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Warning</p>
                <p className="text-2xl font-bold text-warning">{warningCount}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 bg-card border-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-destructive/10">
                <WifiOff className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Offline</p>
                <p className="text-2xl font-bold text-destructive">{offlineCount}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Device Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {devices.map((device) => {
            const config = getStatusConfig(device.status);
            const StatusIcon = config.icon;

            return (
              <Card key={device.id} className="p-6 bg-card border-border">
                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className={`p-3 rounded-lg ${config.bg}`}>
                        <StatusIcon className={`h-6 w-6 ${config.color}`} />
                      </div>
                      <div>
                        <h4 className="font-semibold text-foreground">{device.name}</h4>
                        <p className="text-sm text-muted-foreground">{device.type}</p>
                        <p className="text-xs text-muted-foreground mt-1">{device.location}</p>
                      </div>
                    </div>
                    <Badge variant={config.badge as any}>{device.status}</Badge>
                  </div>

                  {/* Metrics */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Uptime</span>
                      <span className="font-mono font-semibold text-foreground">{device.uptime}%</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">CPU Usage</span>
                        <span className="font-mono text-foreground">{device.cpuUsage}%</span>
                      </div>
                      <Progress value={device.cpuUsage} className="h-2" />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Memory Usage</span>
                        <span className="font-mono text-foreground">{device.memoryUsage}%</span>
                      </div>
                      <Progress value={device.memoryUsage} className="h-2" />
                    </div>

                    {device.threats > 0 && (
                      <div className="flex items-center justify-between p-2 rounded-lg bg-destructive/10">
                        <span className="text-sm text-destructive font-medium">Active Threats</span>
                        <Badge variant="destructive">{device.threats}</Badge>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border">
                      <span>Last seen</span>
                      <span className="font-mono">{new Date(device.lastSeen).toLocaleTimeString()}</span>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
}
