/**
 * Webhook Alert Service
 * 
 * Sends threat alerts to automation platform webhooks for email notifications.
 * Compatible with:
 * - Make (Integromat)
 * - n8n
 * - Zapier
 * - Microsoft Power Automate
 * - Any webhook-compatible service
 * 
 * The service sends standard JSON payloads that can be processed by any platform.
 */

// Alert types
export interface ThreatAlert {
  id: string;
  timestamp: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  type: string;
  source: string;
  target: string;
  description: string;
  anomalyScore: number;
  detectionMethod: string;
  detectedPatterns?: string[];
  temporalAnomalies?: string[];
}

export interface N8nConfig {
  webhookUrl: string;
  enabled: boolean;
  sendOnCritical: boolean;
  sendOnHigh: boolean;
  sendOnMedium: boolean;
  sendOnLow: boolean;
  recipientEmail: string;
  includeDetails: boolean;
  cooldownMinutes: number; // Prevent alert spam
}

export interface AlertResponse {
  success: boolean;
  message: string;
  timestamp: string;
}

// Default configuration
const DEFAULT_CONFIG: N8nConfig = {
  webhookUrl: '',
  enabled: false,
  sendOnCritical: true,
  sendOnHigh: true,
  sendOnMedium: false,
  sendOnLow: false,
  recipientEmail: '',
  includeDetails: true,
  cooldownMinutes: 5,
};

// Storage key for configuration
const CONFIG_STORAGE_KEY = 'ai-ids-n8n-config';

// Track sent alerts to prevent duplicates
const sentAlerts = new Map<string, number>();

/**
 * Load n8n configuration from localStorage
 */
export function loadN8nConfig(): N8nConfig {
  try {
    const stored = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (stored) {
      return { ...DEFAULT_CONFIG, ...JSON.parse(stored) };
    }
  } catch (error) {
    console.error('Failed to load n8n config:', error);
  }
  return DEFAULT_CONFIG;
}

/**
 * Save n8n configuration to localStorage
 */
export function saveN8nConfig(config: N8nConfig): void {
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    console.log('n8n configuration saved');
  } catch (error) {
    console.error('Failed to save n8n config:', error);
  }
}

/**
 * Check if alert should be sent based on severity settings
 */
function shouldSendAlert(config: N8nConfig, severity: string): boolean {
  switch (severity) {
    case 'critical':
      return config.sendOnCritical;
    case 'high':
      return config.sendOnHigh;
    case 'medium':
      return config.sendOnMedium;
    case 'low':
      return config.sendOnLow;
    default:
      return false;
  }
}

/**
 * Check if alert is within cooldown period
 */
function isInCooldown(alertId: string, cooldownMinutes: number): boolean {
  const lastSent = sentAlerts.get(alertId);
  if (!lastSent) return false;
  
  const cooldownMs = cooldownMinutes * 60 * 1000;
  return Date.now() - lastSent < cooldownMs;
}

/**
 * Format alert for email body
 */
function formatAlertForEmail(alert: ThreatAlert, config: N8nConfig): object {
  const baseAlert = {
    subject: `🚨 [${alert.severity.toUpperCase()}] Security Alert: ${alert.type}`,
    severity: alert.severity,
    type: alert.type,
    timestamp: alert.timestamp,
    source: alert.source,
    target: alert.target,
    description: alert.description,
    anomalyScore: alert.anomalyScore,
    recipientEmail: config.recipientEmail,
  };

  if (config.includeDetails) {
    return {
      ...baseAlert,
      detectionMethod: alert.detectionMethod,
      detectedPatterns: alert.detectedPatterns || [],
      temporalAnomalies: alert.temporalAnomalies || [],
      htmlBody: generateHtmlEmail(alert),
    };
  }

  return baseAlert;
}

/**
 * Generate HTML email body
 */
function generateHtmlEmail(alert: ThreatAlert): string {
  const severityColors: Record<string, string> = {
    critical: '#ef4444',
    high: '#f97316',
    medium: '#eab308',
    low: '#22c55e',
  };

  const color = severityColors[alert.severity] || '#6b7280';

  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #1a1a2e; color: #e2e8f0; }
    .container { max-width: 600px; margin: 0 auto; background: #16213e; border-radius: 12px; overflow: hidden; }
    .header { background: ${color}; padding: 20px; text-align: center; }
    .header h1 { margin: 0; color: white; font-size: 24px; }
    .content { padding: 24px; }
    .alert-badge { display: inline-block; background: ${color}; color: white; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; }
    .metric { background: #0f3460; padding: 16px; border-radius: 8px; margin: 12px 0; }
    .metric-label { color: #94a3b8; font-size: 12px; margin-bottom: 4px; }
    .metric-value { color: #e2e8f0; font-size: 18px; font-weight: bold; }
    .score { font-size: 48px; font-weight: bold; color: ${color}; text-align: center; padding: 20px; }
    .patterns { background: #0f3460; padding: 16px; border-radius: 8px; margin: 12px 0; }
    .pattern-item { background: #1a1a2e; padding: 8px 12px; border-radius: 4px; margin: 4px 0; font-size: 13px; }
    .footer { padding: 16px; text-align: center; color: #64748b; font-size: 12px; border-top: 1px solid #334155; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🛡️ AI-IDS Security Alert</h1>
    </div>
    <div class="content">
      <div style="text-align: center; margin-bottom: 20px;">
        <span class="alert-badge">${alert.severity}</span>
      </div>
      
      <h2 style="margin: 0 0 16px 0; color: #f1f5f9;">${alert.type}</h2>
      <p style="color: #94a3b8; margin: 0 0 24px 0;">${alert.description}</p>
      
      <div class="score">
        ${alert.anomalyScore}
        <div style="font-size: 14px; color: #94a3b8;">Anomaly Score</div>
      </div>
      
      <div class="metric">
        <div class="metric-label">Source</div>
        <div class="metric-value">${alert.source}</div>
      </div>
      
      <div class="metric">
        <div class="metric-label">Target</div>
        <div class="metric-value">${alert.target}</div>
      </div>
      
      <div class="metric">
        <div class="metric-label">Detection Method</div>
        <div class="metric-value">${alert.detectionMethod}</div>
      </div>
      
      <div class="metric">
        <div class="metric-label">Timestamp</div>
        <div class="metric-value">${new Date(alert.timestamp).toLocaleString()}</div>
      </div>
      
      ${alert.detectedPatterns && alert.detectedPatterns.length > 0 ? `
      <div class="patterns">
        <div class="metric-label">Detected Patterns</div>
        ${alert.detectedPatterns.map(p => `<div class="pattern-item">⚠️ ${p}</div>`).join('')}
      </div>
      ` : ''}
      
      ${alert.temporalAnomalies && alert.temporalAnomalies.length > 0 ? `
      <div class="patterns">
        <div class="metric-label">Temporal Anomalies</div>
        ${alert.temporalAnomalies.map(a => `<div class="pattern-item">📈 ${a}</div>`).join('')}
      </div>
      ` : ''}
    </div>
    <div class="footer">
      AI-IDS City Defense Platform • Automated Alert System<br>
      This is an automated message. Do not reply directly.
    </div>
  </div>
</body>
</html>
`;
}

/**
 * Send alert to n8n webhook
 */
export async function sendAlertToN8n(alert: ThreatAlert): Promise<AlertResponse> {
  const config = loadN8nConfig();

  // Check if n8n is enabled
  if (!config.enabled) {
    return {
      success: false,
      message: 'n8n alerts are disabled',
      timestamp: new Date().toISOString(),
    };
  }

  // Check if webhook URL is configured
  if (!config.webhookUrl) {
    return {
      success: false,
      message: 'n8n webhook URL not configured',
      timestamp: new Date().toISOString(),
    };
  }

  // Check severity filter
  if (!shouldSendAlert(config, alert.severity)) {
    return {
      success: false,
      message: `Alerts for ${alert.severity} severity are disabled`,
      timestamp: new Date().toISOString(),
    };
  }

  // Check cooldown
  if (isInCooldown(alert.id, config.cooldownMinutes)) {
    return {
      success: false,
      message: `Alert ${alert.id} is in cooldown period`,
      timestamp: new Date().toISOString(),
    };
  }

  try {
    const payload = formatAlertForEmail(alert, config);

    const response = await fetch(config.webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      // Mark alert as sent
      sentAlerts.set(alert.id, Date.now());
      
      // Cleanup old entries
      const cutoff = Date.now() - (config.cooldownMinutes * 60 * 1000 * 2);
      for (const [id, time] of sentAlerts.entries()) {
        if (time < cutoff) sentAlerts.delete(id);
      }

      return {
        success: true,
        message: 'Alert sent successfully to n8n',
        timestamp: new Date().toISOString(),
      };
    } else {
      return {
        success: false,
        message: `n8n webhook returned status ${response.status}`,
        timestamp: new Date().toISOString(),
      };
    }
  } catch (error) {
    console.error('Failed to send alert to n8n:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * Send batch of alerts to n8n
 */
export async function sendBatchAlertsToN8n(alerts: ThreatAlert[]): Promise<AlertResponse[]> {
  const results: AlertResponse[] = [];
  
  for (const alert of alerts) {
    const result = await sendAlertToN8n(alert);
    results.push(result);
    
    // Small delay between requests to avoid overwhelming n8n
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  return results;
}

/**
 * Test n8n webhook connection
 */
export async function testN8nConnection(webhookUrl: string): Promise<AlertResponse> {
  try {
    const testPayload = {
      test: true,
      subject: '🧪 AI-IDS Test Alert',
      message: 'This is a test alert from AI-IDS to verify the n8n webhook connection.',
      timestamp: new Date().toISOString(),
      severity: 'low',
      recipientEmail: loadN8nConfig().recipientEmail,
    };

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testPayload),
    });

    if (response.ok) {
      return {
        success: true,
        message: 'n8n webhook connection successful!',
        timestamp: new Date().toISOString(),
      };
    } else {
      return {
        success: false,
        message: `Webhook returned status ${response.status}: ${response.statusText}`,
        timestamp: new Date().toISOString(),
      };
    }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Connection failed',
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * Get alert statistics
 */
export function getAlertStats(): { totalSent: number; recentAlerts: number } {
  const fiveMinutesAgo = Date.now() - (5 * 60 * 1000);
  const recentAlerts = [...sentAlerts.values()].filter(time => time > fiveMinutesAgo).length;
  
  return {
    totalSent: sentAlerts.size,
    recentAlerts,
  };
}

// Export types
export type { N8nConfig, ThreatAlert, AlertResponse };

