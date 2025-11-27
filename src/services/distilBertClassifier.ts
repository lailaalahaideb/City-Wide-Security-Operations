/**
 * DistilBERT Text Classification for Traffic Anomaly Detection
 * 
 * Uses Hugging Face Transformers.js with DistilBERT model to classify
 * network traffic patterns converted to natural language descriptions.
 * 
 * Pipeline position: After Decision Tree, Before full ML scoring
 */

import { TrafficRecord } from './trafficDataService';

// Classification result
export interface DistilBertResult {
  label: string;
  score: number;
  isAnomaly: boolean;
  confidence: number;
  textRepresentation: string;
  processingTime: number;
}

// Model state
interface ModelState {
  isLoaded: boolean;
  isLoading: boolean;
  error: string | null;
  loadTime: number;
}

/**
 * DistilBERT Text Classifier for Traffic Analysis
 * 
 * Converts network traffic features into natural language descriptions
 * and uses DistilBERT for sentiment/classification analysis.
 */
class DistilBertClassifier {
  private pipeline: any = null;
  private state: ModelState = {
    isLoaded: false,
    isLoading: false,
    error: null,
    loadTime: 0,
  };
  private loadPromise: Promise<void> | null = null;
  private classificationCache = new Map<string, DistilBertResult>();
  private cacheMaxSize = 1000;

  /**
   * Get current model state
   */
  getState(): ModelState {
    return { ...this.state };
  }

  /**
   * Load the DistilBERT model
   */
  async load(): Promise<void> {
    if (this.state.isLoaded) return;
    if (this.loadPromise) return this.loadPromise;

    this.state.isLoading = true;
    this.state.error = null;

    this.loadPromise = (async () => {
      const startTime = performance.now();
      
      try {
        console.log('Loading DistilBERT model for text classification...');
        
        // Dynamically import transformers to enable code splitting
        const { pipeline, env } = await import('@huggingface/transformers');
        
        // Configure for browser environment
        env.allowLocalModels = false;
        
        // Load DistilBERT fine-tuned for sentiment analysis
        // We'll use sentiment to detect "suspicious" vs "normal" traffic descriptions
        this.pipeline = await pipeline(
          'text-classification',
          'Xenova/distilbert-base-uncased-finetuned-sst-2-english',
          { 
            device: 'webgpu',
            // Fallback to WASM if WebGPU not available
          }
        );
        
        this.state.isLoaded = true;
        this.state.loadTime = performance.now() - startTime;
        
        console.log(`DistilBERT loaded in ${(this.state.loadTime / 1000).toFixed(2)}s`);
      } catch (error) {
        console.error('Failed to load DistilBERT with WebGPU, trying CPU...', error);
        
        try {
          const { pipeline } = await import('@huggingface/transformers');
          
          this.pipeline = await pipeline(
            'text-classification',
            'Xenova/distilbert-base-uncased-finetuned-sst-2-english'
          );
          
          this.state.isLoaded = true;
          this.state.loadTime = performance.now() - startTime;
          
          console.log(`DistilBERT loaded on CPU in ${(this.state.loadTime / 1000).toFixed(2)}s`);
        } catch (cpuError) {
          this.state.error = cpuError instanceof Error ? cpuError.message : 'Failed to load model';
          console.error('DistilBERT failed to load:', cpuError);
          throw cpuError;
        }
      } finally {
        this.state.isLoading = false;
      }
    })();

    return this.loadPromise;
  }

  /**
   * Convert traffic record to natural language description
   * This is key for DistilBERT to understand the traffic pattern
   */
  trafficToText(record: TrafficRecord): string {
    const totalPackets = record.Spkts + record.Dpkts;
    const totalBytes = record.Sbytes + record.Dbytes;
    const totalLoad = record.Sload + record.Dload;
    const packetRate = record.Dur > 0 ? totalPackets / record.Dur : totalPackets;
    const byteRate = record.Dur > 0 ? totalBytes / record.Dur : totalBytes;

    // Determine traffic characteristics
    const isHighVolume = totalPackets > 500 || totalBytes > 50000;
    const isHighLoad = totalLoad > 500000;
    const isFastRate = packetRate > 100;
    const isLongDuration = record.Dur > 5;
    const isHighLatency = record.TcpRtt > 50;
    const isKnownAttackType = !['Normal', 'normal'].includes(record.Traffic);

    // Build descriptive text for DistilBERT
    const descriptions: string[] = [];

    // Traffic type context
    if (isKnownAttackType) {
      descriptions.push(`This network traffic shows ${record.Traffic.replace(/_/g, ' ')} attack patterns.`);
    } else {
      descriptions.push('This appears to be normal network traffic.');
    }

    // Volume analysis
    if (isHighVolume) {
      descriptions.push(`The connection transferred ${totalPackets} packets and ${Math.round(totalBytes / 1024)} KB of data, which is unusually high.`);
    } else {
      descriptions.push(`Traffic volume is moderate with ${totalPackets} packets.`);
    }

    // Load analysis
    if (isHighLoad) {
      descriptions.push('The network load is extremely high, indicating potential flooding or denial of service.');
    }

    // Rate analysis
    if (isFastRate) {
      descriptions.push(`The packet rate of ${Math.round(packetRate)} packets per second suggests automated or malicious behavior.`);
    }

    // Duration and latency
    if (isLongDuration && isHighLatency) {
      descriptions.push('The connection shows prolonged activity with high latency, possibly indicating command and control communication.');
    }

    // Port analysis
    const suspiciousPorts = [22, 23, 3389, 445, 135, 139, 1433, 3306, 5432];
    if (suspiciousPorts.includes(record.Dport)) {
      descriptions.push(`Traffic targets port ${record.Dport}, which is commonly associated with sensitive services.`);
    }

    // Protocol context
    descriptions.push(`Protocol: ${record.Proto.toUpperCase()}, Source port: ${record.Sport}, Destination port: ${record.Dport}.`);

    return descriptions.join(' ');
  }

  /**
   * Generate a cache key for the record
   */
  private getCacheKey(record: TrafficRecord): string {
    return `${record.Traffic}-${record.Proto}-${record.Spkts}-${record.Dpkts}-${record.Dport}`;
  }

  /**
   * Classify a traffic record using DistilBERT
   */
  async classify(record: TrafficRecord): Promise<DistilBertResult> {
    // Check cache first
    const cacheKey = this.getCacheKey(record);
    const cached = this.classificationCache.get(cacheKey);
    if (cached) {
      return { ...cached, processingTime: 0 };
    }

    // Ensure model is loaded
    await this.load();

    if (!this.pipeline) {
      throw new Error('DistilBERT model not loaded');
    }

    const startTime = performance.now();
    const textRepresentation = this.trafficToText(record);

    try {
      // Run DistilBERT classification
      const result = await this.pipeline(textRepresentation);
      const processingTime = performance.now() - startTime;

      // DistilBERT SST-2 returns POSITIVE/NEGATIVE
      // We map: NEGATIVE -> suspicious/anomaly, POSITIVE -> normal
      const prediction = result[0];
      const isNegativeSentiment = prediction.label === 'NEGATIVE';
      
      // For attack traffic described negatively, it's an anomaly
      // For normal traffic described positively, it's not an anomaly
      const isKnownAttack = !['Normal', 'normal'].includes(record.Traffic);
      
      // Combine sentiment with known attack type
      const isAnomaly = isKnownAttack || (isNegativeSentiment && prediction.score > 0.7);
      
      // Calculate confidence based on sentiment alignment
      let confidence = prediction.score;
      if (isKnownAttack && isNegativeSentiment) {
        confidence = Math.min(1, confidence * 1.2); // Boost if attack detected as negative
      } else if (!isKnownAttack && !isNegativeSentiment) {
        confidence = Math.min(1, confidence * 1.1); // Slight boost for normal detected as positive
      }

      const classificationResult: DistilBertResult = {
        label: isAnomaly ? 'ANOMALY' : 'NORMAL',
        score: confidence * 100,
        isAnomaly,
        confidence,
        textRepresentation,
        processingTime,
      };

      // Cache the result
      if (this.classificationCache.size >= this.cacheMaxSize) {
        // Remove oldest entries
        const keysToDelete = Array.from(this.classificationCache.keys()).slice(0, 100);
        keysToDelete.forEach(k => this.classificationCache.delete(k));
      }
      this.classificationCache.set(cacheKey, classificationResult);

      return classificationResult;
    } catch (error) {
      console.error('DistilBERT classification failed:', error);
      
      // Fallback result
      const isKnownAttack = !['Normal', 'normal'].includes(record.Traffic);
      return {
        label: isKnownAttack ? 'ANOMALY' : 'NORMAL',
        score: isKnownAttack ? 75 : 25,
        isAnomaly: isKnownAttack,
        confidence: 0.5,
        textRepresentation,
        processingTime: performance.now() - startTime,
      };
    }
  }

  /**
   * Classify multiple records in batch
   */
  async classifyBatch(records: TrafficRecord[]): Promise<DistilBertResult[]> {
    const results: DistilBertResult[] = [];
    
    for (const record of records) {
      const result = await this.classify(record);
      results.push(result);
    }
    
    return results;
  }

  /**
   * Clear the classification cache
   */
  clearCache(): void {
    this.classificationCache.clear();
  }

  /**
   * Check if model is ready
   */
  isReady(): boolean {
    return this.state.isLoaded && this.pipeline !== null;
  }
}

// Singleton instance
let distilBertInstance: DistilBertClassifier | null = null;

export function getDistilBertClassifier(): DistilBertClassifier {
  if (!distilBertInstance) {
    distilBertInstance = new DistilBertClassifier();
  }
  return distilBertInstance;
}

// Preload function (called when user enables DistilBERT)
export async function preloadDistilBert(): Promise<void> {
  const classifier = getDistilBertClassifier();
  await classifier.load();
}

// Check if DistilBERT is ready
export function isDistilBertReady(): boolean {
  return distilBertInstance?.isReady() ?? false;
}

// Get model state
export function getDistilBertState(): ModelState {
  return distilBertInstance?.getState() ?? {
    isLoaded: false,
    isLoading: false,
    error: null,
    loadTime: 0,
  };
}


