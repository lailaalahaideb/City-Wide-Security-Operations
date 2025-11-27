import DashboardLayout from "@/components/DashboardLayout";
import { ExportButton } from "@/components/ExportButton";
import MetricCard from "@/components/MetricCard";
import ThreatFeed from "@/components/ThreatFeed";
import AnomalyChart from "@/components/AnomalyChart";
import DeviceGrid from "@/components/DeviceGrid";
import IncidentTable from "@/components/IncidentTable";
import { Shield, AlertTriangle, Activity, Server, Gauge } from "lucide-react";
import { useTrafficData } from "@/contexts/TrafficDataContext";
import { exportThreatsToCSV, exportThreatsToPDF, exportIncidentsToCSV, exportIncidentsToPDF } from "@/utils/exportUtils";

const Index = () => {
  const { trafficData } = useTrafficData();
  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header with Export */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Threat Monitor</h2>
            <p className="text-muted-foreground">Real-time security overview</p>
          </div>
          <div className="flex gap-2">
            <ExportButton
              label="Export Threats"
              variant="outline"
              size="sm"
              onExportCSV={() => exportThreatsToCSV(trafficData.threats)}
              onExportPDF={() => exportThreatsToPDF(trafficData.threats, trafficData.metrics)}
            />
            <ExportButton
              label="Export Incidents"
              variant="outline"
              size="sm"
              onExportCSV={() => exportIncidentsToCSV(trafficData.incidents)}
              onExportPDF={() => exportIncidentsToPDF(trafficData.incidents)}
            />
          </div>
        </div>

        {/* KPI Metrics */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Active Threats"
            value={trafficData.metrics.activeThreats.toString()}
            icon={AlertTriangle}
            variant="critical"
            trend={{ value: `${trafficData.metrics.anomalyRate.toFixed(2)}% anomaly rate`, positive: false }}
          />
          <MetricCard
            title="Avg Anomaly Score"
            value={trafficData.metrics.avgAnomalyScore.toString()}
            icon={Gauge}
            variant={trafficData.metrics.avgAnomalyScore >= 70 ? "critical" : trafficData.metrics.avgAnomalyScore >= 50 ? "warning" : "default"}
            trend={{ value: trafficData.metrics.avgAnomalyScore >= 70 ? "High risk detected" : "Monitoring active", positive: trafficData.metrics.avgAnomalyScore < 50 }}
          />
          <MetricCard
            title="Traffic Records"
            value={trafficData.metrics.totalTraffic.toLocaleString()}
            icon={Server}
            variant="success"
            trend={{ value: "WUSTL-IIoT-2021", positive: true }}
          />
          <MetricCard
            title="Incidents Logged"
            value={trafficData.incidents.length.toString()}
            icon={Shield}
            variant="warning"
            trend={{ value: "From real dataset", positive: true }}
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <ThreatFeed />
          </div>
          <div>
            <AnomalyChart />
          </div>
        </div>

        {/* Device Health */}
        <DeviceGrid />

        {/* Incident Log */}
        <IncidentTable />
      </div>
    </DashboardLayout>
  );
};

export default Index;
