import { Server, Wifi, Camera, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface Device {
  id: string;
  name: string;
  type: "sensor" | "network" | "camera" | "utility";
  status: "online" | "warning" | "offline";
  zone: string;
  lastUpdate: string;
}

const mockDevices: Device[] = [
  { id: "1", name: "Water Sensor #12", type: "sensor", status: "online", zone: "Zone A", lastUpdate: "1m ago" },
  { id: "2", name: "Traffic Camera #45", type: "camera", status: "online", zone: "Zone B", lastUpdate: "2m ago" },
  { id: "3", name: "Power Grid Node", type: "utility", status: "warning", zone: "Zone C", lastUpdate: "3m ago" },
  { id: "4", name: "Network Gateway", type: "network", status: "online", zone: "Zone A", lastUpdate: "1m ago" },
  { id: "5", name: "Air Quality Sensor", type: "sensor", status: "offline", zone: "Zone D", lastUpdate: "15m ago" },
  { id: "6", name: "Security Camera #78", type: "camera", status: "online", zone: "Zone B", lastUpdate: "30s ago" },
];

const deviceIcons = {
  sensor: Server,
  network: Wifi,
  camera: Camera,
  utility: Zap,
};

const statusConfig = {
  online: { color: "bg-success", text: "text-success", badge: "success" },
  warning: { color: "bg-warning", text: "text-warning", badge: "warning" },
  offline: { color: "bg-destructive", text: "text-destructive", badge: "destructive" },
};

export default function DeviceGrid() {
  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-card-foreground">Device & Sensor Health</h3>
        <p className="text-sm text-muted-foreground">Monitor IoT infrastructure status</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {mockDevices.map((device) => {
          const Icon = deviceIcons[device.type];
          const status = statusConfig[device.status];

          return (
            <div
              key={device.id}
              className="rounded-lg border border-border bg-secondary/50 p-4 transition-all hover:bg-secondary"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-primary/10 p-2">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-card-foreground">{device.name}</h4>
                    <p className="text-xs text-muted-foreground">{device.zone}</p>
                  </div>
                </div>
                <div className={cn("h-2 w-2 rounded-full", status.color)}></div>
              </div>

              <div className="mt-3 flex items-center justify-between">
                <Badge variant="outline" className="text-xs">
                  {device.status}
                </Badge>
                <span className="text-xs text-muted-foreground">{device.lastUpdate}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
