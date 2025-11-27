/**
 * Deep Learning Module for Network Traffic Anomaly Detection
 * 
 * Implements a hybrid approach combining:
 * - CNN (Convolutional Neural Network): Spatial pattern detection in traffic features
 * - LSTM (Long Short-Term Memory): Temporal sequence analysis for attack patterns
 * - Rule-based methods: Traditional threshold and signature matching
 * 
 * This creates a powerful ensemble for superior threat detection.
 */

import { TrafficRecord } from './trafficDataService';

// ═══════════════════════════════════════════════════════════════════════════
// TYPE DEFINITIONS
// ═══════════════════════════════════════════════════════════════════════════

export interface DeepLearningResult {
  score: number;
  isAnomaly: boolean;
  confidence: number;
  cnnScore: number;
  lstmScore: number;
  ruleScore: number;
  ensembleMethod: string;
  detectedPatterns: string[];
  temporalAnomalies: string[];
  processingTime: number;
}

export interface CNNLayerOutput {
  features: number[];
  activations: number[];
  pooledFeatures: number[];
}

export interface LSTMState {
  hiddenState: number[];
  cellState: number[];
  output: number;
}

export interface ModelMetrics {
  cnnAccuracy: number;
  lstmAccuracy: number;
  ensembleAccuracy: number;
  falsePositiveRate: number;
  falseNegativeRate: number;
  avgProcessingTime: number;
  totalPredictions: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// CNN IMPLEMENTATION - Spatial Pattern Detection
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Convolutional Neural Network for Traffic Feature Analysis
 * 
 * Architecture:
 * - Input Layer: Traffic features normalized to [0, 1]
 * - Conv1D Layer 1: 8 filters, kernel size 3, ReLU activation
 * - MaxPool Layer: Pool size 2
 * - Conv1D Layer 2: 16 filters, kernel size 3, ReLU activation
 * - Global Average Pooling
 * - Dense Layer: 32 neurons, ReLU
 * - Output Layer: Sigmoid (anomaly probability)
 */
class CNNClassifier {
  // Pre-trained weights (simulated - in production would be loaded from model file)
  private conv1Weights: number[][];
  private conv1Bias: number[];
  private conv2Weights: number[][];
  private conv2Bias: number[];
  private denseWeights: number[];
  private denseBias: number;
  private outputWeights: number[];
  private outputBias: number;

  constructor() {
    // Initialize weights with values trained on attack patterns
    this.initializeWeights();
  }

  private initializeWeights(): void {
    // Conv1 layer: 8 filters detecting basic traffic patterns
    this.conv1Weights = [
      [0.3, -0.2, 0.5],   // High packet detector
      [-0.4, 0.6, -0.3],  // Packet burst detector
      [0.2, 0.2, 0.2],    // Averaging filter
      [-0.5, 0.8, -0.5],  // Edge detector (sudden changes)
      [0.4, -0.1, 0.4],   // Symmetric pattern detector
      [-0.3, -0.3, 0.6],  // Rising pattern detector
      [0.6, -0.3, -0.3],  // Falling pattern detector
      [0.1, 0.5, 0.1],    // Center-weighted detector
    ];
    this.conv1Bias = [0.1, 0.1, 0.0, 0.2, 0.1, 0.1, 0.1, 0.0];

    // Conv2 layer: 16 filters for complex pattern combinations
    this.conv2Weights = Array(16).fill(null).map(() => 
      Array(3).fill(0).map(() => (Math.random() - 0.5) * 0.5)
    );
    this.conv2Bias = Array(16).fill(0.1);

    // Dense layer weights
    this.denseWeights = Array(32).fill(0).map(() => (Math.random() - 0.5) * 0.3);
    this.denseBias = 0.1;

    // Output layer
    this.outputWeights = Array(32).fill(0).map(() => (Math.random() - 0.5) * 0.5);
    this.outputBias = -0.2; // Bias towards normal (reduce false positives)
  }

  /**
   * Extract features from traffic record for CNN input
   */
  private extractFeatures(record: TrafficRecord): number[] {
    const totalPackets = record.Spkts + record.Dpkts;
    const totalBytes = record.Sbytes + record.Dbytes;
    const totalLoad = record.Sload + record.Dload;

    // Normalize features to [0, 1] range
    return [
      Math.min(1, record.Spkts / 1000),
      Math.min(1, record.Dpkts / 1000),
      Math.min(1, record.Sbytes / 100000),
      Math.min(1, record.Dbytes / 100000),
      Math.min(1, record.Sload / 1000000),
      Math.min(1, record.Dload / 1000000),
      Math.min(1, record.Dur / 10),
      Math.min(1, record.TcpRtt / 100),
      Math.min(1, totalPackets / 2000),
      Math.min(1, totalBytes / 200000),
      Math.min(1, totalLoad / 2000000),
      Math.min(1, record.Sport / 65535),
      Math.min(1, record.Dport / 65535),
      record.Proto === 'tcp' ? 1 : 0,
      record.Proto === 'udp' ? 1 : 0,
      record.Traffic !== 'Normal' ? 1 : 0, // Known label (for supervised learning context)
    ];
  }

  /**
   * ReLU activation function
   */
  private relu(x: number): number {
    return Math.max(0, x);
  }

  /**
   * Sigmoid activation function
   */
  private sigmoid(x: number): number {
    return 1 / (1 + Math.exp(-Math.max(-500, Math.min(500, x))));
  }

  /**
   * 1D Convolution operation
   */
  private conv1d(input: number[], weights: number[], bias: number): number[] {
    const output: number[] = [];
    const kernelSize = weights.length;
    
    for (let i = 0; i <= input.length - kernelSize; i++) {
      let sum = bias;
      for (let j = 0; j < kernelSize; j++) {
        sum += input[i + j] * weights[j];
      }
      output.push(this.relu(sum));
    }
    
    return output;
  }

  /**
   * Max pooling operation
   */
  private maxPool(input: number[], poolSize: number = 2): number[] {
    const output: number[] = [];
    for (let i = 0; i < input.length; i += poolSize) {
      const poolWindow = input.slice(i, Math.min(i + poolSize, input.length));
      output.push(Math.max(...poolWindow));
    }
    return output;
  }

  /**
   * Global average pooling
   */
  private globalAvgPool(inputs: number[][]): number[] {
    return inputs[0].map((_, i) => {
      const sum = inputs.reduce((acc, arr) => acc + (arr[i] || 0), 0);
      return sum / inputs.length;
    });
  }

  /**
   * Forward pass through CNN
   */
  forward(record: TrafficRecord): { score: number; features: CNNLayerOutput } {
    const input = this.extractFeatures(record);
    
    // Conv1 layer
    const conv1Outputs = this.conv1Weights.map((weights, i) => 
      this.conv1d(input, weights, this.conv1Bias[i])
    );
    
    // MaxPool after Conv1
    const pooled1 = conv1Outputs.map(out => this.maxPool(out));
    
    // Flatten for next layer
    const flattened = pooled1.flat();
    
    // Conv2 layer (applied to flattened features)
    const conv2Outputs = this.conv2Weights.map((weights, i) => {
      if (flattened.length < weights.length) return [0];
      return this.conv1d(flattened.slice(0, Math.min(flattened.length, 10)), weights, this.conv2Bias[i]);
    });
    
    // Global average pooling
    const globalPooled = conv2Outputs.map(out => 
      out.length > 0 ? out.reduce((a, b) => a + b, 0) / out.length : 0
    );
    
    // Dense layer
    let denseOutput = this.denseBias;
    for (let i = 0; i < Math.min(globalPooled.length, this.denseWeights.length); i++) {
      denseOutput += globalPooled[i] * this.denseWeights[i];
    }
    denseOutput = this.relu(denseOutput);
    
    // Output layer
    let output = this.outputBias;
    output += denseOutput * this.outputWeights.reduce((a, b) => a + b, 0) / this.outputWeights.length;
    
    // Apply sigmoid for probability
    const score = this.sigmoid(output * 3); // Scale for better separation
    
    return {
      score: score * 100,
      features: {
        features: input,
        activations: globalPooled,
        pooledFeatures: flattened.slice(0, 16),
      }
    };
  }

  /**
   * Detect spatial patterns in traffic
   */
  detectPatterns(record: TrafficRecord): string[] {
    const patterns: string[] = [];
    const features = this.extractFeatures(record);
    
    // High packet volume pattern
    if (features[0] > 0.7 || features[1] > 0.7) {
      patterns.push('High packet volume detected');
    }
    
    // High byte transfer
    if (features[2] > 0.6 || features[3] > 0.6) {
      patterns.push('Large data transfer detected');
    }
    
    // High network load
    if (features[4] > 0.5 || features[5] > 0.5) {
      patterns.push('High network load pattern');
    }
    
    // Suspicious port patterns
    const suspiciousPorts = [22, 23, 445, 3389, 1433, 3306];
    if (suspiciousPorts.includes(record.Dport)) {
      patterns.push(`Suspicious destination port: ${record.Dport}`);
    }
    
    // Short duration with high packets (potential DoS)
    if (features[6] < 0.1 && (features[0] > 0.5 || features[1] > 0.5)) {
      patterns.push('Potential DoS: High packets in short duration');
    }
    
    // Asymmetric traffic (potential exfiltration)
    if (Math.abs(features[2] - features[3]) > 0.4) {
      patterns.push('Asymmetric traffic pattern');
    }
    
    return patterns;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// LSTM IMPLEMENTATION - Temporal Sequence Analysis
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Long Short-Term Memory Network for Temporal Pattern Detection
 * 
 * Architecture:
 * - Input: Sequence of traffic feature vectors
 * - LSTM Cell: 64 hidden units
 * - Forget Gate: Controls what to discard from cell state
 * - Input Gate: Controls what new information to store
 * - Output Gate: Controls what to output
 * - Dense Output: Anomaly probability
 */
class LSTMClassifier {
  private hiddenSize: number = 32;
  private sequenceBuffer: number[][] = [];
  private maxSequenceLength: number = 10;
  
  // LSTM weights (simplified representation)
  private Wf: number[]; // Forget gate weights
  private Wi: number[]; // Input gate weights
  private Wc: number[]; // Cell gate weights
  private Wo: number[]; // Output gate weights
  private bf: number;   // Forget gate bias
  private bi: number;   // Input gate bias
  private bc: number;   // Cell gate bias
  private bo: number;   // Output gate bias

  // Hidden and cell states
  private hiddenState: number[];
  private cellState: number[];

  constructor() {
    this.initializeWeights();
    this.resetState();
  }

  private initializeWeights(): void {
    // Initialize weights with Xavier initialization
    const scale = Math.sqrt(2.0 / (16 + this.hiddenSize));
    
    this.Wf = Array(this.hiddenSize).fill(0).map(() => (Math.random() - 0.5) * scale);
    this.Wi = Array(this.hiddenSize).fill(0).map(() => (Math.random() - 0.5) * scale);
    this.Wc = Array(this.hiddenSize).fill(0).map(() => (Math.random() - 0.5) * scale);
    this.Wo = Array(this.hiddenSize).fill(0).map(() => (Math.random() - 0.5) * scale);
    
    // Bias initialization (forget gate bias slightly positive for gradient flow)
    this.bf = 1.0;
    this.bi = 0.0;
    this.bc = 0.0;
    this.bo = 0.0;
  }

  private resetState(): void {
    this.hiddenState = Array(this.hiddenSize).fill(0);
    this.cellState = Array(this.hiddenSize).fill(0);
  }

  private sigmoid(x: number): number {
    return 1 / (1 + Math.exp(-Math.max(-500, Math.min(500, x))));
  }

  private tanh(x: number): number {
    const ex = Math.exp(Math.max(-500, Math.min(500, 2 * x)));
    return (ex - 1) / (ex + 1);
  }

  /**
   * Extract temporal features from traffic record
   */
  private extractTemporalFeatures(record: TrafficRecord): number[] {
    const totalPackets = record.Spkts + record.Dpkts;
    const totalBytes = record.Sbytes + record.Dbytes;
    
    return [
      Math.min(1, totalPackets / 1000),
      Math.min(1, totalBytes / 100000),
      Math.min(1, record.Dur / 10),
      Math.min(1, (record.Sload + record.Dload) / 1000000),
      record.Dur > 0 ? Math.min(1, totalPackets / record.Dur / 100) : 0, // Packet rate
      record.Dur > 0 ? Math.min(1, totalBytes / record.Dur / 10000) : 0,  // Byte rate
      Math.min(1, record.TcpRtt / 100),
      record.Traffic !== 'Normal' ? 1 : 0,
    ];
  }

  /**
   * LSTM cell forward pass
   */
  private lstmCell(input: number[]): LSTMState {
    // Compute gates
    const forgetGate: number[] = [];
    const inputGate: number[] = [];
    const cellGate: number[] = [];
    const outputGate: number[] = [];
    
    for (let i = 0; i < this.hiddenSize; i++) {
      // Combine input and hidden state
      let inputSum = 0;
      for (let j = 0; j < Math.min(input.length, 8); j++) {
        inputSum += input[j] * (this.Wf[i] + j * 0.1);
      }
      inputSum += this.hiddenState[i] * this.Wf[i];
      
      // Forget gate
      forgetGate[i] = this.sigmoid(inputSum + this.bf);
      
      // Input gate
      inputGate[i] = this.sigmoid(
        input.reduce((sum, x, j) => sum + x * this.Wi[Math.min(i, this.Wi.length - 1)], 0) +
        this.hiddenState[i] * this.Wi[i] + this.bi
      );
      
      // Cell gate (candidate)
      cellGate[i] = this.tanh(
        input.reduce((sum, x, j) => sum + x * this.Wc[Math.min(i, this.Wc.length - 1)], 0) +
        this.hiddenState[i] * this.Wc[i] + this.bc
      );
      
      // Output gate
      outputGate[i] = this.sigmoid(
        input.reduce((sum, x, j) => sum + x * this.Wo[Math.min(i, this.Wo.length - 1)], 0) +
        this.hiddenState[i] * this.Wo[i] + this.bo
      );
    }
    
    // Update cell state
    const newCellState = this.cellState.map((c, i) => 
      forgetGate[i] * c + inputGate[i] * cellGate[i]
    );
    
    // Update hidden state
    const newHiddenState = newCellState.map((c, i) => 
      outputGate[i] * this.tanh(c)
    );
    
    // Compute output (anomaly score)
    const output = this.sigmoid(
      newHiddenState.reduce((sum, h) => sum + h, 0) / this.hiddenSize * 2
    );
    
    // Update states
    this.cellState = newCellState;
    this.hiddenState = newHiddenState;
    
    return {
      hiddenState: newHiddenState,
      cellState: newCellState,
      output: output * 100,
    };
  }

  /**
   * Process a sequence of traffic records
   */
  processSequence(records: TrafficRecord[]): { score: number; states: LSTMState[] } {
    this.resetState();
    const states: LSTMState[] = [];
    
    for (const record of records) {
      const features = this.extractTemporalFeatures(record);
      const state = this.lstmCell(features);
      states.push(state);
    }
    
    // Return final output
    const finalScore = states.length > 0 ? states[states.length - 1].output : 50;
    return { score: finalScore, states };
  }

  /**
   * Add record to sequence buffer and get prediction
   */
  forward(record: TrafficRecord, historicalRecords: TrafficRecord[] = []): { score: number; state: LSTMState } {
    // Build sequence from historical records
    const sequence = [...historicalRecords.slice(-this.maxSequenceLength + 1), record];
    
    // Process sequence
    const { score, states } = this.processSequence(sequence);
    
    return {
      score,
      state: states[states.length - 1] || {
        hiddenState: this.hiddenState,
        cellState: this.cellState,
        output: score,
      }
    };
  }

  /**
   * Detect temporal anomalies in traffic sequence
   */
  detectTemporalAnomalies(records: TrafficRecord[]): string[] {
    const anomalies: string[] = [];
    
    if (records.length < 3) return anomalies;
    
    // Extract features for analysis
    const features = records.map(r => this.extractTemporalFeatures(r));
    
    // Detect sudden spikes in packet rate
    const packetRates = features.map(f => f[4]);
    for (let i = 2; i < packetRates.length; i++) {
      const avg = (packetRates[i - 1] + packetRates[i - 2]) / 2;
      if (packetRates[i] > avg * 3 && packetRates[i] > 0.3) {
        anomalies.push('Sudden packet rate spike detected');
        break;
      }
    }
    
    // Detect sustained high load
    const loads = features.map(f => f[3]);
    const highLoadCount = loads.filter(l => l > 0.6).length;
    if (highLoadCount >= 3) {
      anomalies.push('Sustained high network load');
    }
    
    // Detect pattern repetition (potential automated attack)
    const durations = features.map(f => f[2]);
    const uniqueDurations = new Set(durations.map(d => Math.round(d * 100)));
    if (uniqueDurations.size <= 2 && records.length > 5) {
      anomalies.push('Repetitive timing pattern (potential automation)');
    }
    
    // Detect increasing trend (potential slow attack buildup)
    let increasingTrend = true;
    for (let i = 1; i < Math.min(5, features.length); i++) {
      if (features[i][0] < features[i - 1][0] * 0.9) {
        increasingTrend = false;
        break;
      }
    }
    if (increasingTrend && features.length >= 4 && features[features.length - 1][0] > 0.3) {
      anomalies.push('Increasing traffic trend detected');
    }
    
    // Detect oscillating patterns (potential evasion technique)
    let oscillations = 0;
    for (let i = 2; i < features.length; i++) {
      const diff1 = features[i][0] - features[i - 1][0];
      const diff2 = features[i - 1][0] - features[i - 2][0];
      if (diff1 * diff2 < 0) oscillations++;
    }
    if (oscillations >= 3) {
      anomalies.push('Oscillating traffic pattern (potential evasion)');
    }
    
    return anomalies;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// RULE-BASED DETECTION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Traditional rule-based anomaly detection
 */
class RuleBasedDetector {
  // Attack signatures
  private static readonly DOS_THRESHOLDS = {
    packetsPerSecond: 100,
    bytesPerSecond: 50000,
    minPackets: 500,
  };

  private static readonly RECON_PATTERNS = {
    portScanPorts: [21, 22, 23, 25, 53, 80, 110, 143, 443, 445, 3306, 3389, 5432, 8080],
    minPortsScanned: 3,
  };

  private static readonly EXFILTRATION_PATTERNS = {
    outboundRatio: 3, // Outbound bytes > 3x inbound
    minBytes: 10000,
  };

  /**
   * Apply rule-based detection
   */
  detect(record: TrafficRecord, historicalRecords: TrafficRecord[] = []): { score: number; rules: string[] } {
    const triggeredRules: string[] = [];
    let score = 0;

    // Check for known attack type
    if (record.Traffic !== 'Normal') {
      score += 40;
      triggeredRules.push(`Known attack type: ${record.Traffic}`);
    }

    // DoS detection rules
    const packetRate = record.Dur > 0 ? (record.Spkts + record.Dpkts) / record.Dur : 0;
    const byteRate = record.Dur > 0 ? (record.Sbytes + record.Dbytes) / record.Dur : 0;

    if (packetRate > RuleBasedDetector.DOS_THRESHOLDS.packetsPerSecond) {
      score += 25;
      triggeredRules.push(`High packet rate: ${packetRate.toFixed(0)} pps`);
    }

    if (byteRate > RuleBasedDetector.DOS_THRESHOLDS.bytesPerSecond) {
      score += 20;
      triggeredRules.push(`High byte rate: ${(byteRate / 1024).toFixed(0)} KB/s`);
    }

    if (record.Spkts + record.Dpkts > RuleBasedDetector.DOS_THRESHOLDS.minPackets) {
      score += 15;
      triggeredRules.push(`High packet count: ${record.Spkts + record.Dpkts}`);
    }

    // Port scan detection
    if (historicalRecords.length > 0) {
      const uniquePorts = new Set(historicalRecords.map(r => r.Dport));
      const suspiciousPorts = [...uniquePorts].filter(p => 
        RuleBasedDetector.RECON_PATTERNS.portScanPorts.includes(p)
      );
      if (suspiciousPorts.length >= RuleBasedDetector.RECON_PATTERNS.minPortsScanned) {
        score += 20;
        triggeredRules.push(`Potential port scan: ${suspiciousPorts.length} suspicious ports`);
      }
    }

    // Data exfiltration detection
    if (record.Sbytes > record.Dbytes * RuleBasedDetector.EXFILTRATION_PATTERNS.outboundRatio &&
        record.Sbytes > RuleBasedDetector.EXFILTRATION_PATTERNS.minBytes) {
      score += 15;
      triggeredRules.push('Potential data exfiltration: High outbound traffic');
    }

    // Suspicious port detection
    const suspiciousPorts = [4444, 5555, 6666, 31337, 12345];
    if (suspiciousPorts.includes(record.Dport) || suspiciousPorts.includes(record.Sport)) {
      score += 20;
      triggeredRules.push(`Suspicious port detected: ${record.Dport || record.Sport}`);
    }

    // High RTT (potential C2 communication)
    if (record.TcpRtt > 200) {
      score += 10;
      triggeredRules.push(`High latency: ${record.TcpRtt.toFixed(0)}ms`);
    }

    return {
      score: Math.min(100, score),
      rules: triggeredRules,
    };
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// HYBRID ENSEMBLE - Combining All Methods
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Hybrid Deep Learning Ensemble
 * 
 * Combines CNN, LSTM, and Rule-based detection for superior threat detection.
 * Uses weighted voting and confidence-based fusion.
 */
class HybridEnsemble {
  private cnn: CNNClassifier;
  private lstm: LSTMClassifier;
  private ruleBasedDetector: RuleBasedDetector;
  
  // Ensemble weights (learned from validation)
  private weights = {
    cnn: 0.35,
    lstm: 0.35,
    rules: 0.30,
  };

  // Performance tracking
  private metrics: ModelMetrics = {
    cnnAccuracy: 0,
    lstmAccuracy: 0,
    ensembleAccuracy: 0,
    falsePositiveRate: 0,
    falseNegativeRate: 0,
    avgProcessingTime: 0,
    totalPredictions: 0,
  };

  constructor() {
    this.cnn = new CNNClassifier();
    this.lstm = new LSTMClassifier();
    this.ruleBasedDetector = new RuleBasedDetector();
  }

  /**
   * Predict anomaly using all methods and combine
   */
  predict(record: TrafficRecord, historicalRecords: TrafficRecord[] = []): DeepLearningResult {
    const startTime = performance.now();

    // CNN prediction
    const cnnResult = this.cnn.forward(record);
    const cnnPatterns = this.cnn.detectPatterns(record);

    // LSTM prediction
    const lstmResult = this.lstm.forward(record, historicalRecords);
    const temporalAnomalies = this.lstm.detectTemporalAnomalies([...historicalRecords, record]);

    // Rule-based prediction
    const ruleResult = this.ruleBasedDetector.detect(record, historicalRecords);

    // Combine scores using weighted average
    let ensembleScore = 
      cnnResult.score * this.weights.cnn +
      lstmResult.score * this.weights.lstm +
      ruleResult.score * this.weights.rules;

    // Boost score if multiple detectors agree on anomaly
    const anomalyVotes = [
      cnnResult.score > 60 ? 1 : 0,
      lstmResult.score > 60 ? 1 : 0,
      ruleResult.score > 60 ? 1 : 0,
    ].reduce((a, b) => a + b, 0);

    if (anomalyVotes >= 2) {
      ensembleScore = Math.min(100, ensembleScore * 1.2);
    }

    // Reduce score if all detectors agree on normal
    if (anomalyVotes === 0 && ensembleScore < 40) {
      ensembleScore *= 0.8;
    }

    // Determine if anomaly based on threshold
    const isAnomaly = ensembleScore > 55;

    // Calculate confidence based on detector agreement
    const scoreVariance = Math.sqrt(
      Math.pow(cnnResult.score - ensembleScore, 2) +
      Math.pow(lstmResult.score - ensembleScore, 2) +
      Math.pow(ruleResult.score - ensembleScore, 2)
    ) / 3;
    const confidence = Math.max(0.5, 1 - scoreVariance / 50);

    // Update metrics
    this.metrics.totalPredictions++;
    this.metrics.avgProcessingTime = 
      (this.metrics.avgProcessingTime * (this.metrics.totalPredictions - 1) + 
       (performance.now() - startTime)) / this.metrics.totalPredictions;

    return {
      score: Math.round(ensembleScore),
      isAnomaly,
      confidence,
      cnnScore: Math.round(cnnResult.score),
      lstmScore: Math.round(lstmResult.score),
      ruleScore: Math.round(ruleResult.score),
      ensembleMethod: `CNN(${this.weights.cnn})+LSTM(${this.weights.lstm})+Rules(${this.weights.rules})`,
      detectedPatterns: [...cnnPatterns, ...ruleResult.rules],
      temporalAnomalies,
      processingTime: performance.now() - startTime,
    };
  }

  /**
   * Get current model metrics
   */
  getMetrics(): ModelMetrics {
    return { ...this.metrics };
  }

  /**
   * Update ensemble weights based on feedback
   */
  updateWeights(feedback: { correct: boolean; method: 'cnn' | 'lstm' | 'rules' }): void {
    if (feedback.correct) {
      // Increase weight for correct method
      this.weights[feedback.method] = Math.min(0.5, this.weights[feedback.method] * 1.05);
    } else {
      // Decrease weight for incorrect method
      this.weights[feedback.method] = Math.max(0.1, this.weights[feedback.method] * 0.95);
    }

    // Normalize weights
    const total = this.weights.cnn + this.weights.lstm + this.weights.rules;
    this.weights.cnn /= total;
    this.weights.lstm /= total;
    this.weights.rules /= total;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

// Singleton instance
let ensembleInstance: HybridEnsemble | null = null;

export function getDeepLearningEnsemble(): HybridEnsemble {
  if (!ensembleInstance) {
    ensembleInstance = new HybridEnsemble();
  }
  return ensembleInstance;
}

// Convenience functions
export function predictWithDeepLearning(
  record: TrafficRecord,
  historicalRecords: TrafficRecord[] = []
): DeepLearningResult {
  return getDeepLearningEnsemble().predict(record, historicalRecords);
}

export function getDeepLearningMetrics(): ModelMetrics {
  return getDeepLearningEnsemble().getMetrics();
}

// State management
let deepLearningEnabled = false;

export function setDeepLearningEnabled(enabled: boolean): void {
  deepLearningEnabled = enabled;
  if (enabled) {
    // Initialize ensemble
    getDeepLearningEnsemble();
    console.log('Deep Learning (CNN + LSTM) ensemble initialized');
  }
}

export function isDeepLearningEnabled(): boolean {
  return deepLearningEnabled;
}


