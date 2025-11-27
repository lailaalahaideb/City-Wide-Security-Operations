/**
 * Service to fetch and parse WUSTL-IIoT-2021 dataset
 * Dataset contains real IIoT network traffic with attack classifications
 * 
 * Detection Pipeline:
 * 1. Decision Tree classification (70/15/15 train/val/test split)
 * 2. DistilBERT text classification (Transformer-based)
 * 3. Full ML anomaly detection (optional)
 * 4. Rule-based fallback scoring
 */

import { 
  getTrafficClassifier, 
  trainClassifierWithSplit, 
  splitDataset,
  type ModelMetrics,
  type PredictionResult 
} from './decisionTree';

import {
  getDistilBertClassifier,
  isDistilBertReady,
  getDistilBertState,
  type DistilBertResult
} from './distilBertClassifier';

import {
  getDeepLearningEnsemble,
  isDeepLearningEnabled,
  setDeepLearningEnabled as setDLEnabled,
  getDeepLearningMetrics,
  type DeepLearningResult,
  type ModelMetrics as DLModelMetrics
} from './deepLearning';

export interface TrafficRecord {
  Sport: number;
  Dport: number;
  Proto: string;
  Spkts: number;
  Dpkts: number;
  Sbytes: number;
  Dbytes: number;
  Sload: number;
  Dload: number;
  Dur: number;
  TcpRtt: number;
  Traffic: string; // Normal, DoS, Command_Injection, Reconnaissance, Backdoor
}

export interface ProcessedTrafficData {
  threats: Array<{
    id: string;
    type: string;
    severity: "critical" | "high" | "medium" | "low";
    source: string;
    target: string;
    time: string;
    description: string;
    anomalyScore: number; // 0-100
    sourceIP: string; // Full IP for heatmap
    targetPort: number;
  }>;
  anomalyTrend: Array<{
    time: string;
    normal: number;
    anomaly: number;
  }>;
  metrics: {
    activeThreats: number;
    totalTraffic: number;
    anomalyRate: number;
    avgAnomalyScore: number;
  };
  incidents: Array<{
    id: string;
    timestamp: string;
    type: string;
    severity: "critical" | "high" | "medium" | "low";
    source: string;
    destination: string;
    status: "resolved" | "investigating" | "open";
    details: string;
    anomalyScore: number;
  }>;
  heatmapData: Array<{
    sourceIP: string;
    targetPort: number;
    count: number;
    severity: "critical" | "high" | "medium" | "low";
    avgScore: number;
  }>;
}

const DATASET_URL = "https://www.cse.wustl.edu/~jain/iiot2/ftp/wustl_iiot_2021.zip";

// Attack type to severity mapping
const attackSeverityMap: Record<string, "critical" | "high" | "medium" | "low"> = {
  DoS: "critical",
  Command_Injection: "high",
  Backdoor: "critical",
  Reconnaissance: "medium",
  Normal: "low"
};

// Attack type descriptions
const attackDescriptions: Record<string, string> = {
  DoS: "Denial of Service attack detected",
  Command_Injection: "Command injection attempt identified",
  Backdoor: "Backdoor installation detected",
  Reconnaissance: "Network reconnaissance activity",
  Normal: "Normal traffic pattern"
};

/**
 * Parse CSV data from the dataset
 */
function parseCSV(csvText: string): TrafficRecord[] {
  const lines = csvText.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim());
  
  const records: TrafficRecord[] = [];
  
  for (let i = 1; i < Math.min(lines.length, 10000); i++) { // Process first 10k records
    const values = lines[i].split(',');
    const record: any = {};
    
    headers.forEach((header, index) => {
      const value = values[index]?.trim();
      if (value !== undefined) {
        record[header] = isNaN(Number(value)) ? value : Number(value);
      }
    });
    
    if (record.Traffic) {
      records.push(record as TrafficRecord);
    }
  }
  
  return records;
}

// Flag to enable/disable ML (can be toggled for performance)
let mlEnabled = false; // Disabled by default for faster initial load

// Flag to enable/disable Decision Tree (enabled by default)
let decisionTreeEnabled = true;
let decisionTreeTrained = false;
let dtTrainingMetrics: {
  train: ModelMetrics;
  validation: ModelMetrics;
  test: ModelMetrics;
} | null = null;

// Flag to enable/disable DistilBERT (disabled by default, loads model on enable)
let distilBertEnabled = false;
let distilBertStats = {
  classificationsRun: 0,
  avgProcessingTime: 0,
  cacheHits: 0,
};

export function setMLEnabled(enabled: boolean) {
  mlEnabled = enabled;
}

export function isMLEnabled() {
  return mlEnabled;
}

export function setDecisionTreeEnabled(enabled: boolean) {
  decisionTreeEnabled = enabled;
}

export function isDecisionTreeEnabled() {
  return decisionTreeEnabled;
}

export function isDecisionTreeTrained() {
  return decisionTreeTrained;
}

export function getDecisionTreeMetrics() {
  return dtTrainingMetrics;
}

// DistilBERT functions
export function setDistilBertEnabled(enabled: boolean) {
  distilBertEnabled = enabled;
  if (enabled) {
    // Preload the model when enabled
    getDistilBertClassifier().load().catch(console.error);
  }
}

export function isDistilBertEnabled() {
  return distilBertEnabled;
}

export function getDistilBertStats() {
  return {
    ...distilBertStats,
    isReady: isDistilBertReady(),
    state: getDistilBertState(),
  };
}

export { isDistilBertReady, getDistilBertState };

// Deep Learning (CNN + LSTM) functions
let deepLearningEnabled = false;

export function setDeepLearningEnabled(enabled: boolean) {
  deepLearningEnabled = enabled;
  setDLEnabled(enabled);
}

export function isDeepLearningEnabledFlag() {
  return deepLearningEnabled;
}

export function getDeepLearningStats() {
  return {
    enabled: deepLearningEnabled,
    metrics: getDeepLearningMetrics(),
  };
}

export { isDeepLearningEnabled, getDeepLearningMetrics };

/**
 * Train Decision Tree on traffic records with 70/15/15 split
 */
export async function trainDecisionTree(records: TrafficRecord[]): Promise<{
  train: ModelMetrics;
  validation: ModelMetrics;
  test: ModelMetrics;
}> {
  console.log('Training Decision Tree with 70/15/15 split...');
  
  const metrics = await trainClassifierWithSplit(records);
  
  dtTrainingMetrics = {
    train: metrics.trainMetrics,
    validation: metrics.validationMetrics,
    test: metrics.testMetrics,
  };
  
  decisionTreeTrained = true;
  
  console.log('Decision Tree Training Complete:');
  console.log(`  Train Accuracy: ${(metrics.trainMetrics.accuracy * 100).toFixed(2)}%`);
  console.log(`  Validation Accuracy: ${(metrics.validationMetrics.accuracy * 100).toFixed(2)}%`);
  console.log(`  Test Accuracy: ${(metrics.testMetrics.accuracy * 100).toFixed(2)}%`);
  
  return dtTrainingMetrics;
}

/**
 * Calculate anomaly score using multi-stage hybrid pipeline:
 * 
 * ┌─────────────────────────────────────────────────────────────────────┐
 * │                    HYBRID DETECTION PIPELINE                        │
 * ├─────────────────────────────────────────────────────────────────────┤
 * │ 1. Decision Tree (Fast)         - Traditional ML, instant response │
 * │ 2. CNN + LSTM Ensemble          - Deep Learning spatial/temporal   │
 * │ 3. DistilBERT (Transformer)     - NLP-based text classification   │
 * │ 4. Full ML Model (Optional)     - Heavy Hugging Face inference     │
 * │ 5. Rule-based fallback          - Traditional threshold/signature  │
 * └─────────────────────────────────────────────────────────────────────┘
 */
async function calculateAnomalyScore(
  record: TrafficRecord, 
  severity: "critical" | "high" | "medium" | "low",
  historicalRecords: TrafficRecord[] = []
): Promise<{ 
  score: number; 
  method: string; 
  dtPrediction?: PredictionResult; 
  distilBertResult?: DistilBertResult;
  deepLearningResult?: DeepLearningResult;
}> {
  let dtPrediction: PredictionResult | undefined;
  let distilBertResult: DistilBertResult | undefined;
  let deepLearningResult: DeepLearningResult | undefined;
  
  // ═══════════════════════════════════════════════════════════════════
  // STAGE 1: Decision Tree Classification (Fast)
  // ═══════════════════════════════════════════════════════════════════
  if (decisionTreeEnabled && decisionTreeTrained) {
    try {
      const classifier = getTrafficClassifier();
      dtPrediction = classifier.predict(record);
      
      // If DT is very confident it's normal (>80%), return early
      if (!dtPrediction.isAnomaly && dtPrediction.confidence > 0.8) {
        return { 
          score: Math.round(20 + (1 - dtPrediction.confidence) * 30), 
          method: 'decision_tree',
          dtPrediction 
        };
      }
    } catch (error) {
      console.error('Decision Tree prediction failed:', error);
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // STAGE 2: DistilBERT Text Classification (Transformer-based)
  // ═══════════════════════════════════════════════════════════════════
  if (distilBertEnabled && isDistilBertReady()) {
    try {
      const distilBert = getDistilBertClassifier();
      distilBertResult = await distilBert.classify(record);
      
      // Update stats
      distilBertStats.classificationsRun++;
      distilBertStats.avgProcessingTime = 
        (distilBertStats.avgProcessingTime * (distilBertStats.classificationsRun - 1) + 
         distilBertResult.processingTime) / distilBertStats.classificationsRun;
      
      // If DistilBERT is confident and agrees with DT, use combined score
      if (distilBertResult.confidence > 0.75) {
        const dtScore = dtPrediction?.isAnomaly ? 80 : 30;
        const bertScore = distilBertResult.score;
        
        // If both agree on anomaly
        if (dtPrediction?.isAnomaly && distilBertResult.isAnomaly) {
          const combinedScore = Math.min(100, (dtScore * 0.4 + bertScore * 0.6));
          
          // Stage 3: Optionally refine with full ML
          if (mlEnabled) {
            try {
              const { mlAnomalyDetector } = await import('./mlAnomalyDetection');
              const mlResult = await mlAnomalyDetector.detectAnomaly(record, historicalRecords);
              const finalScore = Math.round((combinedScore * 0.5 + mlResult.score * 0.5));
              return { 
                score: finalScore, 
                method: 'decision_tree+distilbert+ml', 
                dtPrediction,
                distilBertResult 
              };
            } catch (error) {
              console.error('ML detection failed:', error);
            }
          }
          
          return { 
            score: Math.round(combinedScore), 
            method: 'decision_tree+distilbert', 
            dtPrediction,
            distilBertResult 
          };
        }
        
        // If both agree it's normal
        if (!dtPrediction?.isAnomaly && !distilBertResult.isAnomaly) {
          return { 
            score: Math.round(20 + (1 - distilBertResult.confidence) * 20), 
            method: 'decision_tree+distilbert', 
            dtPrediction,
            distilBertResult 
          };
        }
        
        // If they disagree, use DistilBERT's assessment with lower confidence
        return { 
          score: Math.round(bertScore * 0.8), 
          method: 'distilbert', 
          dtPrediction,
          distilBertResult 
        };
      }
    } catch (error) {
      console.error('DistilBERT classification failed:', error);
    }
  }
  
  // ═══════════════════════════════════════════════════════════════════
  // STAGE 3: Deep Learning (CNN + LSTM) Ensemble
  // ═══════════════════════════════════════════════════════════════════
  if (deepLearningEnabled) {
    try {
      const dlEnsemble = getDeepLearningEnsemble();
      deepLearningResult = dlEnsemble.predict(record, historicalRecords);
      
      // If Deep Learning is confident, use its score
      if (deepLearningResult.confidence > 0.7) {
        // Combine with previous stages if available
        let combinedScore = deepLearningResult.score;
        let method = 'cnn+lstm';
        
        if (dtPrediction) {
          const dtScore = dtPrediction.isAnomaly ? 80 : 20;
          combinedScore = combinedScore * 0.6 + dtScore * 0.4;
          method = 'decision_tree+cnn+lstm';
        }
        
        if (distilBertResult) {
          combinedScore = combinedScore * 0.7 + distilBertResult.score * 0.3;
          method += '+distilbert';
        }
        
        // Optionally refine with full ML
        if (mlEnabled && deepLearningResult.isAnomaly) {
          try {
            const { mlAnomalyDetector } = await import('./mlAnomalyDetection');
            const mlResult = await mlAnomalyDetector.detectAnomaly(record, historicalRecords);
            combinedScore = combinedScore * 0.6 + mlResult.score * 0.4;
            method += '+ml';
          } catch (error) {
            console.error('ML detection failed:', error);
          }
        }
        
        return { 
          score: Math.round(combinedScore), 
          method, 
          dtPrediction, 
          distilBertResult,
          deepLearningResult 
        };
      }
    } catch (error) {
      console.error('Deep Learning prediction failed:', error);
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // STAGE 4: Full ML Anomaly Detection (if DT detected anomaly)
  // ═══════════════════════════════════════════════════════════════════
  if (dtPrediction?.isAnomaly && dtPrediction.confidence > 0.6) {
    const boostedScore = Math.min(100, 70 + dtPrediction.confidence * 30);
    
    if (mlEnabled) {
      try {
        const { mlAnomalyDetector } = await import('./mlAnomalyDetection');
        const mlResult = await mlAnomalyDetector.detectAnomaly(record, historicalRecords);
        const combinedScore = Math.round(boostedScore * 0.4 + mlResult.score * 0.6);
        return { score: combinedScore, method: 'decision_tree+ml', dtPrediction, distilBertResult, deepLearningResult };
      } catch (error) {
        console.error('ML detection failed:', error);
      }
    }
    
    return { score: Math.round(boostedScore), method: 'decision_tree', dtPrediction, distilBertResult, deepLearningResult };
  }
  
  // ═══════════════════════════════════════════════════════════════════
  // STAGE 5: ML-only path (if other stages didn't return)
  // ═══════════════════════════════════════════════════════════════════
  if (mlEnabled) {
    try {
      const { mlAnomalyDetector } = await import('./mlAnomalyDetection');
      const mlResult = await mlAnomalyDetector.detectAnomaly(record, historicalRecords);
      return { score: mlResult.score, method: 'ml', dtPrediction, distilBertResult, deepLearningResult };
    } catch (error) {
      console.error('ML detection failed, using fallback:', error);
    }
  }
  
  // ═══════════════════════════════════════════════════════════════════
  // STAGE 6: Rule-based fallback
  // ═══════════════════════════════════════════════════════════════════
  const ruleBasedScore = calculateRuleBasedScore(record, severity);
  return { score: ruleBasedScore, method: 'rule_based', dtPrediction, distilBertResult, deepLearningResult };
}

/**
 * Fast rule-based anomaly scoring (no ML overhead)
 */
function calculateRuleBasedScore(
  record: TrafficRecord,
  severity: "critical" | "high" | "medium" | "low"
): number {
  const severityScore = {
    critical: 95,
    high: 75,
    medium: 50,
    low: 25
  }[severity];
  
  const packetAnomaly = Math.min(20, (record.Spkts + record.Dpkts) / 100);
  const loadAnomaly = Math.min(15, record.Sload / 100000);
  const rttAnomaly = Math.min(10, record.TcpRtt / 10);
  
  const finalScore = Math.min(100, severityScore + packetAnomaly + loadAnomaly + rttAnomaly);
  return Math.round(finalScore);
}

/**
 * Process raw traffic records into dashboard-ready data
 */
export async function processTrafficData(records: TrafficRecord[]): Promise<ProcessedTrafficData> {
  const now = Date.now();
  const threats = [];
  const incidents = [];
  let anomalyCount = 0;
  const heatmapMap = new Map<string, { count: number; scores: number[]; severity: "critical" | "high" | "medium" | "low" }>();
  
  // Train Decision Tree if enabled and not yet trained
  if (decisionTreeEnabled && !decisionTreeTrained && records.length > 100) {
    console.log('Auto-training Decision Tree on dataset...');
    try {
      await trainDecisionTree(records);
    } catch (error) {
      console.error('Failed to train Decision Tree:', error);
    }
  }
  
  // Group by hour for anomaly trend (last 24 hours)
  const hourlyData = new Map<number, { normal: number; anomaly: number }>();
  for (let i = 0; i < 24; i++) {
    hourlyData.set(i, { normal: 0, anomaly: 0 });
  }
  
  // Process records
  const attackRecords = records.filter(r => r.Traffic !== "Normal");
  const normalRecords = records.filter(r => r.Traffic === "Normal");
  
  // Sample attacks for threat feed - process with Decision Tree + ML pipeline
  const threatPromises = attackRecords.slice(0, 50).map(async (record, index) => {
    const minutesAgo = Math.floor(Math.random() * 120);
    const hour = new Date(now - minutesAgo * 60000).getHours();
    const severity = attackSeverityMap[record.Traffic] || "medium";
    const historicalContext = records.slice(Math.max(0, index - 10), index);
    const scoreResult = await calculateAnomalyScore(record, severity, historicalContext);
    const sourceIP = `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
    const heatmapKey = `${sourceIP}:${record.Dport}`;
    
    return { 
      record, index, minutesAgo, hour, severity, 
      anomalyScore: scoreResult.score, 
      scoringMethod: scoreResult.method,
      sourceIP, heatmapKey 
    };
  });
  
  const threatResults = await Promise.all(threatPromises);
  
  threatResults.forEach(({ record, index, minutesAgo, hour, severity, anomalyScore, sourceIP, heatmapKey }) => {
    threats.push({
      id: `threat-${index}`,
      type: record.Traffic.replace(/_/g, ' '),
      severity,
      source: `${sourceIP.split('.').slice(0, 3).join('.')}.${record.Sport}`,
      target: `Port ${record.Dport}`,
      time: minutesAgo < 60 ? `${minutesAgo} min ago` : `${Math.floor(minutesAgo / 60)}h ago`,
      description: attackDescriptions[record.Traffic] || "Suspicious activity detected",
      anomalyScore,
      sourceIP,
      targetPort: record.Dport
    });
    
    // Build heatmap data
    if (!heatmapMap.has(heatmapKey)) {
      heatmapMap.set(heatmapKey, { count: 0, scores: [], severity });
    }
    const heatmapEntry = heatmapMap.get(heatmapKey)!;
    heatmapEntry.count++;
    heatmapEntry.scores.push(anomalyScore);
    if (severity === 'critical' || (severity === 'high' && heatmapEntry.severity !== 'critical')) {
      heatmapEntry.severity = severity;
    }
    
    // Add to hourly trend
    const hourData = hourlyData.get(hour);
    if (hourData) {
      hourData.anomaly++;
    }
  });
  
  // Add normal traffic to trend
  normalRecords.slice(0, 1000).forEach(record => {
    const hour = Math.floor(Math.random() * 24);
    const hourData = hourlyData.get(hour);
    if (hourData) {
      hourData.normal++;
    }
  });
  
  // Create anomaly trend
  const anomalyTrend = Array.from(hourlyData.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([hour, data]) => ({
      time: `${hour.toString().padStart(2, '0')}:00`,
      normal: Math.floor(data.normal / 10),
      anomaly: data.anomaly
    }));
  
  // Create incidents with Decision Tree + ML analysis
  const incidentPromises = attackRecords.slice(0, 20).map(async (record, index) => {
    const minutesAgo = Math.floor(Math.random() * 300);
    const statuses: ("resolved" | "investigating" | "open")[] = ["resolved", "investigating", "open"];
    const severity = attackSeverityMap[record.Traffic] || "medium";
    const historicalContext = records.slice(Math.max(0, index - 10), index);
    const scoreResult = await calculateAnomalyScore(record, severity, historicalContext);
    
    return {
      id: `inc-${index}`,
      timestamp: new Date(now - minutesAgo * 60000).toISOString(),
      type: record.Traffic.replace(/_/g, ' '),
      severity,
      source: `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${record.Sport}`,
      destination: `Port ${record.Dport}`,
      status: statuses[Math.floor(Math.random() * statuses.length)],
      details: `${record.Spkts} packets, ${Math.floor(record.Sbytes / 1024)} KB transferred (${scoreResult.method})`,
      anomalyScore: scoreResult.score
    };
  });
  
  const incidentResults = await Promise.all(incidentPromises);
  incidents.push(...incidentResults);
  
  // Process heatmap data
  const heatmapData = Array.from(heatmapMap.entries()).map(([key, data]) => {
    const [sourceIP, targetPort] = key.split(':');
    return {
      sourceIP,
      targetPort: parseInt(targetPort),
      count: data.count,
      severity: data.severity,
      avgScore: Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length)
    };
  }).sort((a, b) => b.count - a.count).slice(0, 50);
  
  // Calculate average anomaly score
  const avgAnomalyScore = threats.length > 0
    ? Math.round(threats.reduce((sum, t) => sum + t.anomalyScore, 0) / threats.length)
    : 0;
  
  return {
    threats: threats.slice(0, 20),
    anomalyTrend,
    metrics: {
      activeThreats: attackRecords.length,
      totalTraffic: records.length,
      anomalyRate: (attackRecords.length / records.length) * 100,
      avgAnomalyScore
    },
    incidents: incidents.slice(0, 15),
    heatmapData
  };
}

/**
 * Mock data for development (simulates real dataset patterns)
 */
export async function getMockTrafficData(): Promise<ProcessedTrafficData> {
  // This simulates the actual dataset distribution:
  // 92.72% Normal, 7.28% Attacks (DoS 89.98%, Recon 9.46%, Cmd Injection 0.31%, Backdoor 0.25%)
  const mockRecords: TrafficRecord[] = [];
  
  // Generate mock records based on actual dataset statistics
  for (let i = 0; i < 1000; i++) {
    const isAttack = Math.random() > 0.9272; // 7.28% attack rate
    let traffic = "Normal";
    
    if (isAttack) {
      const rand = Math.random();
      if (rand < 0.8998) traffic = "DoS";
      else if (rand < 0.9944) traffic = "Reconnaissance";
      else if (rand < 0.9975) traffic = "Command_Injection";
      else traffic = "Backdoor";
    }
    
    mockRecords.push({
      Sport: Math.floor(Math.random() * 65535),
      Dport: Math.floor(Math.random() * 65535),
      Proto: Math.random() > 0.5 ? "tcp" : "udp",
      Spkts: Math.floor(Math.random() * 1000),
      Dpkts: Math.floor(Math.random() * 1000),
      Sbytes: Math.floor(Math.random() * 100000),
      Dbytes: Math.floor(Math.random() * 100000),
      Sload: Math.random() * 1000000,
      Dload: Math.random() * 1000000,
      Dur: Math.random() * 10,
      TcpRtt: Math.random() * 100,
      Traffic: traffic
    });
  }
  
  return await processTrafficData(mockRecords);
}

// Export singleton instance with mock data
let cachedData: ProcessedTrafficData | null = null;
let cachePromise: Promise<ProcessedTrafficData> | null = null;
let lastMlState: boolean = false;

export async function getTrafficData(): Promise<ProcessedTrafficData> {
  // Invalidate cache if ML state changed
  const currentMlState = mlEnabled;
  if (lastMlState !== currentMlState) {
    cachedData = null;
    lastMlState = currentMlState;
  }
  
  if (cachedData) {
    return cachedData;
  }
  
  if (cachePromise) {
    return cachePromise;
  }
  
  cachePromise = getMockTrafficData();
  cachedData = await cachePromise;
  cachePromise = null;
  
  return cachedData;
}

// Clear cache to force refresh
export function clearTrafficDataCache() {
  cachedData = null;
  cachePromise = null;
}
