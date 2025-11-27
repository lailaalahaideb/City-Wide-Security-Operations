import DashboardLayout from "@/components/DashboardLayout";
import { ExportButton } from "@/components/ExportButton";
import ThreatHeatmap from "@/components/ThreatHeatmap";
import { useTrafficData } from "@/contexts/TrafficDataContext";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { TrendingUp, AlertTriangle, Activity, Shield } from "lucide-react";
import {
  exportThreatsToCSV,
  exportThreatsToPDF,
  exportAnalyticsToCSV,
  exportAnalyticsToPDF,
} from "@/utils/exportUtils";

export default function Analytics() {
  const { trafficData } = useTrafficData();

  // Attack type distribution
  const attackDistribution = trafficData.threats.reduce((acc, threat) => {
    const existing = acc.find((item) => item.name === threat.type);
    if (existing) {
      existing.value += 1;
    } else {
      acc.push({ name: threat.type, value: 1 });
    }
    return acc;
  }, [] as { name: string; value: number }[]);

  // Severity distribution
  const severityDistribution = trafficData.threats.reduce((acc, threat) => {
    const existing = acc.find((item) => item.name === threat.severity);
    if (existing) {
      existing.value += 1;
    } else {
      acc.push({ name: threat.severity, value: 1 });
    }
    return acc;
  }, [] as { name: string; value: number }[]);

  // Protocol analysis
  const protocolData = [
    { protocol: "TCP", attacks: Math.floor(trafficData.threats.length * 0.45), normal: 12500 },
    { protocol: "UDP", attacks: Math.floor(trafficData.threats.length * 0.35), normal: 8200 },
    { protocol: "ICMP", attacks: Math.floor(trafficData.threats.length * 0.15), normal: 3100 },
    { protocol: "Other", attacks: Math.floor(trafficData.threats.length * 0.05), normal: 1500 },
  ];

  // Traffic volume trends (24 hours)
  const trafficTrends = trafficData.anomalyTrend.map((item) => ({
    time: item.time,
    current: item.anomaly + item.normal,
    baseline: item.normal,
    anomalies: item.anomaly,
  }));

  // Top attack sources
  const topSources = trafficData.threats
    .reduce((acc, threat) => {
      const existing = acc.find((item) => item.source === threat.source);
      if (existing) {
        existing.count += 1;
      } else {
        acc.push({ source: threat.source, count: 1, severity: threat.severity });
      }
      return acc;
    }, [] as { source: string; count: number; severity: string }[])
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
  
  // Anomaly score distribution
  const scoreDistribution = [
    { range: "0-39", count: trafficData.threats.filter(t => t.anomalyScore < 40).length, label: "Low" },
    { range: "40-69", count: trafficData.threats.filter(t => t.anomalyScore >= 40 && t.anomalyScore < 70).length, label: "Medium" },
    { range: "70-89", count: trafficData.threats.filter(t => t.anomalyScore >= 70 && t.anomalyScore < 90).length, label: "High" },
    { range: "90-100", count: trafficData.threats.filter(t => t.anomalyScore >= 90).length, label: "Critical" }
  ];

  const COLORS = [
    "hsl(var(--chart-1))",
    "hsl(var(--chart-2))",
    "hsl(var(--chart-3))",
    "hsl(var(--chart-4))",
    "hsl(var(--chart-5))",
  ];

  const SEVERITY_COLORS: Record<string, string> = {
    critical: "hsl(var(--destructive))",
    high: "hsl(var(--warning))",
    medium: "hsl(var(--chart-3))",
    low: "hsl(var(--success))",
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-bold text-foreground">Analytics Dashboard</h3>
            <p className="text-muted-foreground">Deep insights into attack patterns and network behavior</p>
          </div>
          <ExportButton
            label="Export Analytics"
            onExportCSV={() => exportAnalyticsToCSV({ attackDistribution, severityDistribution, topSources })}
            onExportPDF={() =>
              exportAnalyticsToPDF({
                attackDistribution,
                severityDistribution,
                topSources,
                metrics: trafficData.metrics,
              })
            }
          />
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4 bg-card border-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-destructive/10">
                <AlertTriangle className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Critical Threats</p>
                <p className="text-2xl font-bold text-foreground">
                  {trafficData.threats.filter((t) => t.severity === "critical").length}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-4 bg-card border-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Activity className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Attack Types</p>
                <p className="text-2xl font-bold text-foreground">{attackDistribution.length}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 bg-card border-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-chart-3/10">
                <TrendingUp className="h-5 w-5 text-chart-3" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Peak Hour</p>
                <p className="text-2xl font-bold text-foreground">
                  {trafficTrends.reduce((max, item) => (item.current > max.current ? item : max)).time}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-4 bg-card border-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-chart-2/10">
                <Shield className="h-5 w-5 text-chart-2" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Avg Anomaly Score</p>
                <p className="text-2xl font-bold text-foreground">{trafficData.metrics.avgAnomalyScore}</p>
              </div>
            </div>
          </Card>
        </div>

        <Tabs defaultValue="patterns" className="space-y-6">
          <TabsList className="bg-muted">
            <TabsTrigger value="patterns">Attack Patterns</TabsTrigger>
            <TabsTrigger value="traffic">Traffic Analysis</TabsTrigger>
            <TabsTrigger value="sources">Threat Sources</TabsTrigger>
            <TabsTrigger value="anomaly">Anomaly Scores</TabsTrigger>
            <TabsTrigger value="protocols">Protocol Analysis</TabsTrigger>
          </TabsList>

          {/* Attack Patterns Tab */}
          <TabsContent value="patterns" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="p-6 bg-card border-border">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-lg font-semibold text-foreground">Attack Type Distribution</h4>
                <ExportButton
                  label="Export"
                  size="sm"
                  variant="ghost"
                  onExportCSV={() => exportThreatsToCSV(trafficData.threats)}
                  onExportPDF={() => exportThreatsToPDF(trafficData.threats, trafficData.metrics)}
                />
              </div>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={attackDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {attackDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </Card>

              <Card className="p-6 bg-card border-border">
                <h4 className="text-lg font-semibold text-foreground mb-4">Severity Breakdown</h4>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={severityDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" />
                    <YAxis stroke="hsl(var(--muted-foreground))" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                      }}
                    />
                    <Bar dataKey="value" fill="hsl(var(--primary))">
                      {severityDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={SEVERITY_COLORS[entry.name] || COLORS[index]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            </div>

            <Card className="p-6 bg-card border-border">
              <h4 className="text-lg font-semibold text-foreground mb-4">Attack Frequency by Type</h4>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={attackDistribution} layout="horizontal">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" stroke="hsl(var(--muted-foreground))" />
                  <YAxis dataKey="name" type="category" stroke="hsl(var(--muted-foreground))" width={150} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                    }}
                  />
                  <Bar dataKey="value" fill="hsl(var(--chart-1))" />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </TabsContent>

          {/* Traffic Analysis Tab */}
          <TabsContent value="traffic" className="space-y-6">
            <Card className="p-6 bg-card border-border">
              <h4 className="text-lg font-semibold text-foreground mb-4">24-Hour Traffic Evolution</h4>
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={trafficTrends}>
                  <defs>
                    <linearGradient id="colorCurrent" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorBaseline" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" />
                  <YAxis stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                    }}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="current"
                    stroke="hsl(var(--primary))"
                    fillOpacity={1}
                    fill="url(#colorCurrent)"
                    name="Current Traffic"
                  />
                  <Area
                    type="monotone"
                    dataKey="baseline"
                    stroke="hsl(var(--chart-2))"
                    fillOpacity={1}
                    fill="url(#colorBaseline)"
                    name="Baseline"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Card>

            <Card className="p-6 bg-card border-border">
              <h4 className="text-lg font-semibold text-foreground mb-4">Anomaly Detection Timeline</h4>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={trafficTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" />
                  <YAxis stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="anomalies"
                    stroke="hsl(var(--destructive))"
                    strokeWidth={2}
                    dot={{ fill: "hsl(var(--destructive))" }}
                    name="Detected Anomalies"
                  />
                </LineChart>
              </ResponsiveContainer>
            </Card>
          </TabsContent>

          {/* Anomaly Scores Tab */}
          <TabsContent value="anomaly" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="p-6 bg-card border-border">
                <h4 className="text-lg font-semibold text-foreground mb-4">Anomaly Score Distribution</h4>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={scoreDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="range" stroke="hsl(var(--muted-foreground))" />
                    <YAxis stroke="hsl(var(--muted-foreground))" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                      }}
                    />
                    <Bar dataKey="count" fill="hsl(var(--primary))">
                      {scoreDistribution.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={
                            entry.label === "Critical" ? "hsl(var(--destructive))" :
                            entry.label === "High" ? "hsl(var(--warning))" :
                            entry.label === "Medium" ? "hsl(var(--chart-3))" :
                            "hsl(var(--success))"
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Card>

              <Card className="p-6 bg-card border-border">
                <h4 className="text-lg font-semibold text-foreground mb-4">Score Statistics</h4>
                <div className="space-y-4">
                  <div className="p-4 rounded-lg bg-background/50">
                    <p className="text-sm text-muted-foreground">Average Score</p>
                    <p className="text-3xl font-bold text-foreground mt-1">{trafficData.metrics.avgAnomalyScore}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-background/50">
                    <p className="text-sm text-muted-foreground">Highest Score</p>
                    <p className="text-3xl font-bold text-destructive mt-1">
                      {Math.max(...trafficData.threats.map(t => t.anomalyScore))}
                    </p>
                  </div>
                  <div className="p-4 rounded-lg bg-background/50">
                    <p className="text-sm text-muted-foreground">Lowest Score</p>
                    <p className="text-3xl font-bold text-success mt-1">
                      {Math.min(...trafficData.threats.map(t => t.anomalyScore))}
                    </p>
                  </div>
                </div>
              </Card>
            </div>

            <ThreatHeatmap />
          </TabsContent>

          {/* Threat Sources Tab */}
          <TabsContent value="sources" className="space-y-6">
            <Card className="p-6 bg-card border-border">
              <h4 className="text-lg font-semibold text-foreground mb-4">Top Attack Sources</h4>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={topSources}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="source" stroke="hsl(var(--muted-foreground))" />
                  <YAxis stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                    }}
                  />
                  <Legend />
                  <Bar dataKey="count" fill="hsl(var(--chart-1))" name="Attack Count" />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <Card className="p-6 bg-card border-border">
              <h4 className="text-lg font-semibold text-foreground mb-4">Source IP Analysis</h4>
              <div className="space-y-3">
                {topSources.map((source, index) => (
                  <div
                    key={source.source}
                    className="flex items-center justify-between p-3 rounded-lg bg-background/50 hover:bg-background transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-sm font-mono text-muted-foreground">#{index + 1}</div>
                      <div>
                        <p className="font-mono text-sm text-foreground">{source.source}</p>
                        <Badge variant="outline" className="mt-1 text-xs">
                          {source.severity}
                        </Badge>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-foreground">{source.count}</p>
                      <p className="text-xs text-muted-foreground">attacks</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* Protocol Analysis Tab */}
          <TabsContent value="protocols" className="space-y-6">
            <Card className="p-6 bg-card border-border">
              <h4 className="text-lg font-semibold text-foreground mb-4">Traffic by Protocol</h4>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={protocolData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="protocol" stroke="hsl(var(--muted-foreground))" />
                  <YAxis stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                    }}
                  />
                  <Legend />
                  <Bar dataKey="normal" fill="hsl(var(--success))" name="Normal Traffic" />
                  <Bar dataKey="attacks" fill="hsl(var(--destructive))" name="Attack Traffic" />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-6 bg-card border-border">
                <h4 className="text-lg font-semibold text-foreground mb-4">Protocol Distribution</h4>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={protocolData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ protocol, percent }) => `${protocol}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="attacks"
                    >
                      {protocolData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </Card>

              <Card className="p-6 bg-card border-border">
                <h4 className="text-lg font-semibold text-foreground mb-4">Protocol Statistics</h4>
                <div className="space-y-4 pt-4">
                  {protocolData.map((protocol, index) => (
                    <div key={protocol.protocol} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-foreground">{protocol.protocol}</span>
                        <span className="text-sm text-muted-foreground">
                          {protocol.attacks} / {protocol.normal + protocol.attacks}
                        </span>
                      </div>
                      <div className="h-2 bg-background rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${(protocol.attacks / (protocol.normal + protocol.attacks)) * 100}%`,
                            backgroundColor: COLORS[index % COLORS.length],
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
