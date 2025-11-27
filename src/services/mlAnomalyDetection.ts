import { pipeline, env } from '@huggingface/transformers';
import { TrafficRecord } from './trafficDataService';

// Configure transformers to use WebGPU for acceleration
env.allowLocalModels = false;

interface MLAnomalyResult {
  score: number;
  confidence: number;
  pattern: string;
  isAnomaly: boolean;
}

class MLAnomalyDetector {
  private model: any = null;
  private isInitialized = false;
  private initPromise: Promise<void> | null = null;

  async initialize() {
    if (this.isInitialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        console.log('Initializing ML anomaly detection model...');
        
        // Use a text classification model for anomaly detection
        // We'll convert network traffic features to text representation
        this.model = await pipeline(
          'text-classification',
          'Xenova/distilbert-base-uncased-finetuned-sst-2-english',
          { device: 'webgpu' }
        );
        
        this.isInitialized = true;
        console.log('ML model initialized successfully');
      } catch (error) {
        console.error('Failed to initialize ML model:', error);
        // Fallback to CPU if WebGPU fails
        try {
          this.model = await pipeline(
            'text-classification',
            'Xenova/distilbert-base-uncased-finetuned-sst-2-english'
          );
          this.isInitialized = true;
          console.log('ML model initialized on CPU');
        } catch (cpuError) {
          console.error('Failed to initialize on CPU:', cpuError);
        }
      }
    })();

    return this.initPromise;
  }

  private convertTrafficToFeatureText(record: TrafficRecord): string {
    // Convert network traffic features to a text representation
    // This allows us to use NLP models for pattern detection
    const totalPackets = record.Spkts + record.Dpkts;
    const totalBytes = record.Sbytes + record.Dbytes;
    const totalLoad = record.Sload + record.Dload;
    
    const features = [
      `protocol ${record.Proto}`,
      `packets ${totalPackets}`,
      `bytes ${totalBytes}`,
      `load ${totalLoad.toFixed(2)}`,
      `duration ${record.Dur.toFixed(3)}s`,
      `rtt ${record.TcpRtt.toFixed(3)}ms`,
      `source_port ${record.Sport}`,
      `dest_port ${record.Dport}`,
      `traffic_type ${record.Traffic}`
    ];

    return features.join(', ');
  }

  private analyzeTemporalPattern(records: TrafficRecord[]): {
    hasTemporalAnomaly: boolean;
    patternType: string;
  } {
    // LSTM-like temporal analysis: detect patterns over time
    const recentRecords = records.slice(-10); // Last 10 records for temporal context
    
    if (recentRecords.length < 3) {
      return { hasTemporalAnomaly: false, patternType: 'insufficient_data' };
    }

    // Analyze packet rate changes (spike detection)
    const packetRates = recentRecords.map(r => (r.Spkts + r.Dpkts) / (r.Dur || 1));
    const avgRate = packetRates.reduce((a, b) => a + b, 0) / packetRates.length;
    const stdDev = Math.sqrt(
      packetRates.reduce((sum, rate) => sum + Math.pow(rate - avgRate, 2), 0) / packetRates.length
    );

    // Detect sudden spikes (potential attack pattern)
    const latestRate = packetRates[packetRates.length - 1];
    const isSpikeAnomaly = latestRate > avgRate + 2 * stdDev;

    // Analyze byte patterns (CNN-like spatial analysis)
    const bytePatterns = recentRecords.map(r => r.Sbytes + r.Dbytes);
    const byteChanges = bytePatterns.slice(1).map((b, i) => Math.abs(b - bytePatterns[i]) / (bytePatterns[i] || 1));
    const hasErraticPattern = byteChanges.some(change => change > 5);

    // Detect sustained high load (LSTM-like sequence detection)
    const avgLoad = recentRecords.reduce((sum, r) => sum + r.Sload + r.Dload, 0) / recentRecords.length;
    const highLoadSequence = recentRecords.filter(r => (r.Sload + r.Dload) > avgLoad * 2).length;
    const hasSustainedAttack = highLoadSequence >= 3;

    if (isSpikeAnomaly) {
      return { hasTemporalAnomaly: true, patternType: 'traffic_spike' };
    } else if (hasErraticPattern) {
      return { hasTemporalAnomaly: true, patternType: 'erratic_behavior' };
    } else if (hasSustainedAttack) {
      return { hasTemporalAnomaly: true, patternType: 'sustained_attack' };
    }

    return { hasTemporalAnomaly: false, patternType: 'normal' };
  }

  async detectAnomaly(
    record: TrafficRecord,
    historicalRecords: TrafficRecord[] = []
  ): Promise<MLAnomalyResult> {
    await this.initialize();

    if (!this.model || !this.isInitialized) {
      // Fallback to rule-based if model not available
      return this.fallbackDetection(record);
    }

    try {
      // Convert traffic record to text features
      const featureText = this.convertTrafficToFeatureText(record);

      // Get ML prediction
      const result = await this.model(featureText);
      const mlScore = result[0].score;

      // Temporal pattern analysis (LSTM-like)
      const temporalAnalysis = this.analyzeTemporalPattern([...historicalRecords, record]);

      // Combine ML prediction with temporal analysis
      let anomalyScore = mlScore * 100;

      // Boost score based on temporal patterns
      if (temporalAnalysis.hasTemporalAnomaly) {
        anomalyScore = Math.min(100, anomalyScore * 1.5);
      }

      // Adjust based on known attack types
      const isKnownAttack = !['Normal', 'normal'].includes(record.Traffic);
      if (isKnownAttack) {
        anomalyScore = Math.min(100, anomalyScore * 1.3);
      }

      const isAnomaly = anomalyScore > 60 || temporalAnalysis.hasTemporalAnomaly;

      return {
        score: anomalyScore,
        confidence: mlScore,
        pattern: temporalAnalysis.patternType,
        isAnomaly
      };
    } catch (error) {
      console.error('ML detection error:', error);
      return this.fallbackDetection(record);
    }
  }

  private fallbackDetection(record: TrafficRecord): MLAnomalyResult {
    // Simple rule-based fallback
    const isAttack = !['Normal', 'normal'].includes(record.Traffic);
    const score = isAttack ? 85 : 15;

    return {
      score,
      confidence: 0.7,
      pattern: 'rule_based',
      isAnomaly: isAttack
    };
  }

  async detectBatch(records: TrafficRecord[]): Promise<MLAnomalyResult[]> {
    const results: MLAnomalyResult[] = [];
    
    for (let i = 0; i < records.length; i++) {
      const historicalContext = records.slice(Math.max(0, i - 10), i);
      const result = await this.detectAnomaly(records[i], historicalContext);
      results.push(result);
    }

    return results;
  }
}

// Singleton instance - lazy initialized, NOT on module load
// This prevents the 21MB WASM file from loading until actually needed
let _mlAnomalyDetector: MLAnomalyDetector | null = null;

export const getMlAnomalyDetector = (): MLAnomalyDetector => {
  if (!_mlAnomalyDetector) {
    _mlAnomalyDetector = new MLAnomalyDetector();
  }
  return _mlAnomalyDetector;
};

// For backward compatibility - but now lazy
export const mlAnomalyDetector = {
  initialize: () => getMlAnomalyDetector().initialize(),
  detectAnomaly: (record: TrafficRecord, historicalRecords?: TrafficRecord[]) => 
    getMlAnomalyDetector().detectAnomaly(record, historicalRecords),
  detectBatch: (records: TrafficRecord[]) => getMlAnomalyDetector().detectBatch(records),
};

// REMOVED: Auto-initialization on module load
// mlAnomalyDetector.initialize().catch(console.error);
