import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { ExportButton } from "@/components/ExportButton";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTrafficData } from "@/contexts/TrafficDataContext";
import { exportIncidentsToCSV, exportIncidentsToPDF } from "@/utils/exportUtils";
import { Search, Filter, Eye, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import IncidentDetailsDialog from "@/components/IncidentDetailsDialog";

export default function Incidents() {
  const { trafficData } = useTrafficData();
  const [searchTerm, setSearchTerm] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedIncident, setSelectedIncident] = useState<any>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const filteredIncidents = trafficData.incidents.filter((incident) => {
    const matchesSearch =
      incident.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      incident.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      incident.source.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesSeverity = severityFilter === "all" || incident.severity === severityFilter;
    const matchesStatus = statusFilter === "all" || incident.status === statusFilter;

    return matchesSearch && matchesSeverity && matchesStatus;
  });

  const openIncidents = trafficData.incidents.filter((i) => i.status === "open");
  const investigatingIncidents = trafficData.incidents.filter((i) => i.status === "investigating");
  const resolvedIncidents = trafficData.incidents.filter((i) => i.status === "resolved");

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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-bold text-foreground">Incident Management</h3>
            <p className="text-muted-foreground">Track and respond to security incidents</p>
          </div>
          <ExportButton
            label="Export Incidents"
            onExportCSV={() => exportIncidentsToCSV(filteredIncidents)}
            onExportPDF={() => exportIncidentsToPDF(filteredIncidents)}
          />
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4 bg-card border-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <AlertCircle className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Incidents</p>
                <p className="text-2xl font-bold text-foreground">{trafficData.incidents.length}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 bg-card border-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-destructive/10">
                <AlertCircle className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Open</p>
                <p className="text-2xl font-bold text-destructive">{openIncidents.length}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 bg-card border-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-warning/10">
                <Clock className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Investigating</p>
                <p className="text-2xl font-bold text-warning">{investigatingIncidents.length}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 bg-card border-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-success/10">
                <CheckCircle2 className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Resolved</p>
                <p className="text-2xl font-bold text-success">{resolvedIncidents.length}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Filters */}
        <Card className="p-4 bg-card border-border">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search incidents by ID, type, or source IP..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severities</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="investigating">Investigating</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Card>

        {/* Incidents List */}
        <Tabs defaultValue="all" className="space-y-4">
          <TabsList className="bg-muted">
            <TabsTrigger value="all">All ({filteredIncidents.length})</TabsTrigger>
            <TabsTrigger value="open">Open ({openIncidents.length})</TabsTrigger>
            <TabsTrigger value="investigating">Investigating ({investigatingIncidents.length})</TabsTrigger>
            <TabsTrigger value="resolved">Resolved ({resolvedIncidents.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4">
            {filteredIncidents.map((incident) => {
              const severityConfig = getSeverityConfig(incident.severity);
              const statusConfig = getStatusConfig(incident.status);
              const StatusIcon = statusConfig.icon;

              return (
                <Card key={incident.id} className="p-6 bg-card border-border hover:border-primary/50 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h4 className="font-mono text-sm font-semibold text-primary">{incident.id}</h4>
                        <Badge variant={severityConfig.variant}>{incident.severity}</Badge>
                        <Badge variant={statusConfig.variant}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {incident.status}
                        </Badge>
                      </div>

                      <div>
                        <h5 className="font-semibold text-foreground">{incident.type}</h5>
                        <p className="text-sm text-muted-foreground mt-1">{incident.details}</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-muted-foreground">Source: </span>
                          <span className="font-mono text-foreground">{incident.source}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Destination: </span>
                          <span className="font-mono text-foreground">{incident.destination}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Timestamp: </span>
                          <span className="font-mono text-foreground">
                            {new Date(incident.timestamp).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setSelectedIncident(incident);
                        setDialogOpen(true);
                      }}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Details
                    </Button>
                  </div>
                </Card>
              );
            })}
          </TabsContent>

          <TabsContent value="open" className="space-y-4">
            {openIncidents.map((incident) => {
              const severityConfig = getSeverityConfig(incident.severity);
              const statusConfig = getStatusConfig(incident.status);
              const StatusIcon = statusConfig.icon;

              return (
                <Card key={incident.id} className="p-6 bg-card border-border hover:border-primary/50 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h4 className="font-mono text-sm font-semibold text-primary">{incident.id}</h4>
                        <Badge variant={severityConfig.variant}>{incident.severity}</Badge>
                        <Badge variant={statusConfig.variant}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {incident.status}
                        </Badge>
                      </div>

                      <div>
                        <h5 className="font-semibold text-foreground">{incident.type}</h5>
                        <p className="text-sm text-muted-foreground mt-1">{incident.details}</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-muted-foreground">Source: </span>
                          <span className="font-mono text-foreground">{incident.source}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Destination: </span>
                          <span className="font-mono text-foreground">{incident.destination}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Timestamp: </span>
                          <span className="font-mono text-foreground">
                            {new Date(incident.timestamp).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setSelectedIncident(incident);
                        setDialogOpen(true);
                      }}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Details
                    </Button>
                  </div>
                </Card>
              );
            })}
          </TabsContent>

          <TabsContent value="investigating" className="space-y-4">
            {investigatingIncidents.map((incident) => {
              const severityConfig = getSeverityConfig(incident.severity);
              const statusConfig = getStatusConfig(incident.status);
              const StatusIcon = statusConfig.icon;

              return (
                <Card key={incident.id} className="p-6 bg-card border-border hover:border-primary/50 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h4 className="font-mono text-sm font-semibold text-primary">{incident.id}</h4>
                        <Badge variant={severityConfig.variant}>{incident.severity}</Badge>
                        <Badge variant={statusConfig.variant}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {incident.status}
                        </Badge>
                      </div>

                      <div>
                        <h5 className="font-semibold text-foreground">{incident.type}</h5>
                        <p className="text-sm text-muted-foreground mt-1">{incident.details}</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-muted-foreground">Source: </span>
                          <span className="font-mono text-foreground">{incident.source}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Destination: </span>
                          <span className="font-mono text-foreground">{incident.destination}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Timestamp: </span>
                          <span className="font-mono text-foreground">
                            {new Date(incident.timestamp).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setSelectedIncident(incident);
                        setDialogOpen(true);
                      }}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Details
                    </Button>
                  </div>
                </Card>
              );
            })}
          </TabsContent>

          <TabsContent value="resolved" className="space-y-4">
            {resolvedIncidents.map((incident) => {
              const severityConfig = getSeverityConfig(incident.severity);
              const statusConfig = getStatusConfig(incident.status);
              const StatusIcon = statusConfig.icon;

              return (
                <Card key={incident.id} className="p-6 bg-card border-border hover:border-primary/50 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h4 className="font-mono text-sm font-semibold text-primary">{incident.id}</h4>
                        <Badge variant={severityConfig.variant}>{incident.severity}</Badge>
                        <Badge variant={statusConfig.variant}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {incident.status}
                        </Badge>
                      </div>

                      <div>
                        <h5 className="font-semibold text-foreground">{incident.type}</h5>
                        <p className="text-sm text-muted-foreground mt-1">{incident.details}</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-muted-foreground">Source: </span>
                          <span className="font-mono text-foreground">{incident.source}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Destination: </span>
                          <span className="font-mono text-foreground">{incident.destination}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Timestamp: </span>
                          <span className="font-mono text-foreground">
                            {new Date(incident.timestamp).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setSelectedIncident(incident);
                        setDialogOpen(true);
                      }}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Details
                    </Button>
                  </div>
                </Card>
              );
            })}
          </TabsContent>
        </Tabs>

        <IncidentDetailsDialog
          incident={selectedIncident}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
        />
      </div>
    </DashboardLayout>
  );
}
