import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";
import { useTrafficData } from "@/contexts/TrafficDataContext";

export default function AnomalyChart() {
  const { trafficData } = useTrafficData();
  const data = trafficData.anomalyTrend;

  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-card-foreground">Anomaly Detection Trends</h3>
        <p className="text-sm text-muted-foreground">24-hour activity comparison</p>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="colorNormal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
              <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorAnomaly" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.3} />
              <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis 
            dataKey="time" 
            stroke="hsl(var(--muted-foreground))"
            style={{ fontSize: '12px' }}
          />
          <YAxis 
            stroke="hsl(var(--muted-foreground))"
            style={{ fontSize: '12px' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--popover))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "8px",
              color: "hsl(var(--popover-foreground))",
            }}
          />
          <Area
            type="monotone"
            dataKey="normal"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            fill="url(#colorNormal)"
            name="Normal Traffic"
          />
          <Area
            type="monotone"
            dataKey="anomaly"
            stroke="hsl(var(--destructive))"
            strokeWidth={2}
            fill="url(#colorAnomaly)"
            name="Anomalies"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
