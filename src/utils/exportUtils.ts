// Lazy load jsPDF only when needed (saves ~200KB on initial load)
const loadPdfLibraries = async () => {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable")
  ]);
  return { jsPDF, autoTable };
};

/**
 * Convert data to CSV format and trigger download
 */
export function exportToCSV(data: any[], filename: string, headers?: string[]) {
  if (data.length === 0) {
    console.warn("No data to export");
    return;
  }

  // Get headers from first object if not provided
  const csvHeaders = headers || Object.keys(data[0]);
  
  // Create CSV content
  const csvContent = [
    csvHeaders.join(","), // Header row
    ...data.map(row => 
      csvHeaders.map(header => {
        const value = row[header];
        // Handle values that might contain commas or quotes
        if (typeof value === "string" && (value.includes(",") || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value ?? "";
      }).join(",")
    )
  ].join("\n");

  // Create blob and download
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}.csv`);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Export threat data to CSV
 */
export function exportThreatsToCSV(threats: any[]) {
  const formattedThreats = threats.map(threat => ({
    Type: threat.type,
    Severity: threat.severity,
    Source: threat.source,
    Destination: threat.destination,
    Timestamp: threat.timestamp,
    Status: threat.status || "Active"
  }));

  exportToCSV(formattedThreats, `threat-report-${new Date().toISOString().split("T")[0]}`);
}

/**
 * Export incidents to CSV
 */
export function exportIncidentsToCSV(incidents: any[]) {
  const formattedIncidents = incidents.map(incident => ({
    ID: incident.id,
    Type: incident.type,
    Severity: incident.severity,
    Source: incident.source,
    Destination: incident.destination,
    Status: incident.status,
    Timestamp: incident.timestamp,
    Details: incident.details
  }));

  exportToCSV(formattedIncidents, `incident-report-${new Date().toISOString().split("T")[0]}`);
}

/**
 * Export analytics data to CSV
 */
export function exportAnalyticsToCSV(data: {
  attackDistribution: any[];
  severityDistribution: any[];
  topSources: any[];
}) {
  const timestamp = new Date().toISOString().split("T")[0];
  
  // Export attack distribution
  exportToCSV(
    data.attackDistribution,
    `attack-distribution-${timestamp}`,
    ["name", "value"]
  );

  // Export severity distribution
  setTimeout(() => {
    exportToCSV(
      data.severityDistribution,
      `severity-distribution-${timestamp}`,
      ["name", "value"]
    );
  }, 100);

  // Export top sources
  setTimeout(() => {
    exportToCSV(
      data.topSources.map(s => ({
        source: s.source,
        count: s.count,
        severity: s.severity
      })),
      `top-attack-sources-${timestamp}`,
      ["source", "count", "severity"]
    );
  }, 200);
}

/**
 * Generate PDF report for threats
 */
export async function exportThreatsToPDF(threats: any[], metrics?: any) {
  const { jsPDF, autoTable } = await loadPdfLibraries();
  const doc = new jsPDF();
  const timestamp = new Date().toLocaleString();

  // Add header
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42); // Dark color
  doc.text("AI-IDS Threat Report", 14, 20);
  
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated: ${timestamp}`, 14, 28);
  doc.text("City-Wide Security Operations", 14, 34);

  // Add metrics summary if provided
  if (metrics) {
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text("Summary", 14, 45);
    
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    let yPos = 52;
    doc.text(`Total Threats: ${metrics.activeThreats || threats.length}`, 14, yPos);
    yPos += 7;
    doc.text(`Total Traffic Records: ${metrics.totalTraffic || "N/A"}`, 14, yPos);
    yPos += 7;
    doc.text(`Anomaly Rate: ${metrics.anomalyRate || "N/A"}%`, 14, yPos);
    yPos += 15;
  }

  // Add threats table
  const tableData = threats.slice(0, 50).map(threat => [
    threat.type,
    threat.severity,
    threat.source,
    threat.destination,
    threat.timestamp
  ]);

  autoTable(doc, {
    head: [["Type", "Severity", "Source", "Destination", "Timestamp"]],
    body: tableData,
    startY: metrics ? 80 : 45,
    theme: "grid",
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold"
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    styles: {
      fontSize: 8,
      cellPadding: 3
    }
  });

  // Add footer
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Page ${i} of ${pageCount}`,
      doc.internal.pageSize.getWidth() / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: "center" }
    );
  }

  doc.save(`threat-report-${new Date().toISOString().split("T")[0]}.pdf`);
}

/**
 * Generate PDF report for incidents
 */
export async function exportIncidentsToPDF(incidents: any[]) {
  const { jsPDF, autoTable } = await loadPdfLibraries();
  const doc = new jsPDF();
  const timestamp = new Date().toLocaleString();

  // Add header
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text("Incident Management Report", 14, 20);
  
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated: ${timestamp}`, 14, 28);
  doc.text("City-Wide Security Operations", 14, 34);

  // Add statistics
  const criticalCount = incidents.filter(i => i.severity === "critical").length;
  const openCount = incidents.filter(i => i.status === "open").length;
  const resolvedCount = incidents.filter(i => i.status === "resolved").length;

  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text("Statistics", 14, 45);
  
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`Total Incidents: ${incidents.length}`, 14, 52);
  doc.text(`Critical: ${criticalCount}`, 14, 59);
  doc.text(`Open: ${openCount}`, 14, 66);
  doc.text(`Resolved: ${resolvedCount}`, 14, 73);

  // Add incidents table
  const tableData = incidents.map(incident => [
    incident.id,
    incident.type,
    incident.severity,
    incident.status,
    incident.source,
    incident.timestamp
  ]);

  autoTable(doc, {
    head: [["ID", "Type", "Severity", "Status", "Source", "Timestamp"]],
    body: tableData,
    startY: 85,
    theme: "grid",
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold"
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    styles: {
      fontSize: 8,
      cellPadding: 3
    }
  });

  // Add footer
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Page ${i} of ${pageCount}`,
      doc.internal.pageSize.getWidth() / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: "center" }
    );
  }

  doc.save(`incident-report-${new Date().toISOString().split("T")[0]}.pdf`);
}

/**
 * Generate comprehensive analytics PDF report
 */
export async function exportAnalyticsToPDF(data: {
  attackDistribution: any[];
  severityDistribution: any[];
  topSources: any[];
  metrics: any;
}) {
  const { jsPDF, autoTable } = await loadPdfLibraries();
  const doc = new jsPDF();
  const timestamp = new Date().toLocaleString();

  // Add header
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text("Analytics Report", 14, 20);
  
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated: ${timestamp}`, 14, 28);
  doc.text("City-Wide Security Operations", 14, 34);

  let yPos = 45;

  // Attack Distribution
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text("Attack Type Distribution", 14, yPos);
  
  autoTable(doc, {
    head: [["Attack Type", "Count"]],
    body: data.attackDistribution.map(item => [item.name, item.value]),
    startY: yPos + 5,
    theme: "grid",
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold"
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    }
  });

  yPos = (doc as any).lastAutoTable.finalY + 15;

  // Severity Distribution
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text("Severity Distribution", 14, yPos);
  
  autoTable(doc, {
    head: [["Severity", "Count"]],
    body: data.severityDistribution.map(item => [item.name, item.value]),
    startY: yPos + 5,
    theme: "grid",
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold"
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    }
  });

  yPos = (doc as any).lastAutoTable.finalY + 15;

  // Top Attack Sources
  if (yPos > 250) {
    doc.addPage();
    yPos = 20;
  }

  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text("Top Attack Sources", 14, yPos);
  
  autoTable(doc, {
    head: [["Source IP", "Attack Count", "Severity"]],
    body: data.topSources.map(item => [item.source, item.count, item.severity]),
    startY: yPos + 5,
    theme: "grid",
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold"
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    }
  });

  // Add footer
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Page ${i} of ${pageCount}`,
      doc.internal.pageSize.getWidth() / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: "center" }
    );
  }

  doc.save(`analytics-report-${new Date().toISOString().split("T")[0]}.pdf`);
}
