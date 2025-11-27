/**
 * Decision Tree Classifier for Traffic Anomaly Detection
 * 
 * Implements a CART (Classification and Regression Trees) algorithm
 * for classifying network traffic as normal or anomalous.
 */

import { TrafficRecord } from './trafficDataService';

// Tree node structure
interface TreeNode {
  feature?: string;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
  label?: string;
  probability?: number;
  samples?: number;
}

// Training configuration
interface DecisionTreeConfig {
  maxDepth: number;
  minSamplesSplit: number;
  minSamplesLeaf: number;
}

// Dataset split result
export interface DatasetSplit<T> {
  train: T[];
  validation: T[];
  test: T[];
}

// Model metrics
export interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  confusionMatrix: {
    truePositive: number;
    trueNegative: number;
    falsePositive: number;
    falseNegative: number;
  };
}

// Prediction result
export interface PredictionResult {
  label: string;
  probability: number;
  isAnomaly: boolean;
  confidence: number;
}

/**
 * Split dataset into training, validation, and test sets
 * Default split: 70% train, 15% validation, 15% test
 */
export function splitDataset<T>(
  data: T[],
  trainRatio: number = 0.70,
  validationRatio: number = 0.15,
  testRatio: number = 0.15,
  shuffle: boolean = true
): DatasetSplit<T> {
  // Validate ratios
  const totalRatio = trainRatio + validationRatio + testRatio;
  if (Math.abs(totalRatio - 1.0) > 0.001) {
    throw new Error(`Split ratios must sum to 1.0, got ${totalRatio}`);
  }

  // Create a copy and optionally shuffle
  let dataset = [...data];
  if (shuffle) {
    dataset = shuffleArray(dataset);
  }

  const totalSize = dataset.length;
  const trainSize = Math.floor(totalSize * trainRatio);
  const validationSize = Math.floor(totalSize * validationRatio);

  return {
    train: dataset.slice(0, trainSize),
    validation: dataset.slice(trainSize, trainSize + validationSize),
    test: dataset.slice(trainSize + validationSize),
  };
}

/**
 * Fisher-Yates shuffle algorithm
 */
function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Decision Tree Classifier
 */
export class DecisionTreeClassifier {
  private root: TreeNode | null = null;
  private config: DecisionTreeConfig;
  private featureNames: string[] = [];
  private classes: string[] = [];
  private isTrained: boolean = false;

  constructor(config: Partial<DecisionTreeConfig> = {}) {
    this.config = {
      maxDepth: config.maxDepth ?? 10,
      minSamplesSplit: config.minSamplesSplit ?? 5,
      minSamplesLeaf: config.minSamplesLeaf ?? 2,
    };
  }

  /**
   * Extract features from traffic record
   */
  private extractFeatures(record: TrafficRecord): number[] {
    return [
      record.Spkts,
      record.Dpkts,
      record.Sbytes,
      record.Dbytes,
      record.Sload,
      record.Dload,
      record.Dur,
      record.TcpRtt,
      record.Sport,
      record.Dport,
      record.Spkts + record.Dpkts, // Total packets
      record.Sbytes + record.Dbytes, // Total bytes
      record.Sload + record.Dload, // Total load
      record.Dur > 0 ? (record.Spkts + record.Dpkts) / record.Dur : 0, // Packet rate
      record.Dur > 0 ? (record.Sbytes + record.Dbytes) / record.Dur : 0, // Byte rate
    ];
  }

  /**
   * Get feature names for interpretability
   */
  private getFeatureNames(): string[] {
    return [
      'Spkts', 'Dpkts', 'Sbytes', 'Dbytes', 'Sload', 'Dload',
      'Dur', 'TcpRtt', 'Sport', 'Dport', 'TotalPackets',
      'TotalBytes', 'TotalLoad', 'PacketRate', 'ByteRate'
    ];
  }

  /**
   * Calculate Gini impurity for a set of labels
   */
  private giniImpurity(labels: string[]): number {
    if (labels.length === 0) return 0;
    
    const counts = new Map<string, number>();
    for (const label of labels) {
      counts.set(label, (counts.get(label) || 0) + 1);
    }

    let impurity = 1.0;
    for (const count of counts.values()) {
      const prob = count / labels.length;
      impurity -= prob * prob;
    }
    return impurity;
  }

  /**
   * Calculate information gain for a split
   */
  private informationGain(
    parentLabels: string[],
    leftLabels: string[],
    rightLabels: string[]
  ): number {
    const parentImpurity = this.giniImpurity(parentLabels);
    const leftWeight = leftLabels.length / parentLabels.length;
    const rightWeight = rightLabels.length / parentLabels.length;
    
    const weightedChildImpurity =
      leftWeight * this.giniImpurity(leftLabels) +
      rightWeight * this.giniImpurity(rightLabels);

    return parentImpurity - weightedChildImpurity;
  }

  /**
   * Find the best split for a node
   */
  private findBestSplit(
    features: number[][],
    labels: string[]
  ): { feature: number; threshold: number; gain: number } | null {
    let bestGain = 0;
    let bestFeature = -1;
    let bestThreshold = 0;

    const numFeatures = features[0]?.length || 0;

    for (let featureIdx = 0; featureIdx < numFeatures; featureIdx++) {
      // Get unique values for this feature
      const values = [...new Set(features.map(f => f[featureIdx]))].sort((a, b) => a - b);

      // Try thresholds between consecutive values
      for (let i = 0; i < values.length - 1; i++) {
        const threshold = (values[i] + values[i + 1]) / 2;

        const leftLabels: string[] = [];
        const rightLabels: string[] = [];

        for (let j = 0; j < features.length; j++) {
          if (features[j][featureIdx] <= threshold) {
            leftLabels.push(labels[j]);
          } else {
            rightLabels.push(labels[j]);
          }
        }

        // Skip if split doesn't meet minimum samples requirement
        if (leftLabels.length < this.config.minSamplesLeaf ||
            rightLabels.length < this.config.minSamplesLeaf) {
          continue;
        }

        const gain = this.informationGain(labels, leftLabels, rightLabels);

        if (gain > bestGain) {
          bestGain = gain;
          bestFeature = featureIdx;
          bestThreshold = threshold;
        }
      }
    }

    if (bestFeature === -1) return null;

    return {
      feature: bestFeature,
      threshold: bestThreshold,
      gain: bestGain,
    };
  }

  /**
   * Get majority class and its probability
   */
  private getMajorityClass(labels: string[]): { label: string; probability: number } {
    const counts = new Map<string, number>();
    for (const label of labels) {
      counts.set(label, (counts.get(label) || 0) + 1);
    }

    let maxCount = 0;
    let majorityLabel = '';
    for (const [label, count] of counts) {
      if (count > maxCount) {
        maxCount = count;
        majorityLabel = label;
      }
    }

    return {
      label: majorityLabel,
      probability: maxCount / labels.length,
    };
  }

  /**
   * Build tree recursively
   */
  private buildTree(
    features: number[][],
    labels: string[],
    depth: number
  ): TreeNode {
    const { label, probability } = this.getMajorityClass(labels);

    // Check stopping conditions
    if (
      depth >= this.config.maxDepth ||
      labels.length < this.config.minSamplesSplit ||
      new Set(labels).size === 1
    ) {
      return { label, probability, samples: labels.length };
    }

    const bestSplit = this.findBestSplit(features, labels);

    if (!bestSplit || bestSplit.gain === 0) {
      return { label, probability, samples: labels.length };
    }

    // Split the data
    const leftFeatures: number[][] = [];
    const leftLabels: string[] = [];
    const rightFeatures: number[][] = [];
    const rightLabels: string[] = [];

    for (let i = 0; i < features.length; i++) {
      if (features[i][bestSplit.feature] <= bestSplit.threshold) {
        leftFeatures.push(features[i]);
        leftLabels.push(labels[i]);
      } else {
        rightFeatures.push(features[i]);
        rightLabels.push(labels[i]);
      }
    }

    return {
      feature: this.featureNames[bestSplit.feature],
      threshold: bestSplit.threshold,
      left: this.buildTree(leftFeatures, leftLabels, depth + 1),
      right: this.buildTree(rightFeatures, rightLabels, depth + 1),
      samples: labels.length,
    };
  }

  /**
   * Train the decision tree on traffic records
   */
  train(records: TrafficRecord[]): void {
    if (records.length === 0) {
      throw new Error('Cannot train on empty dataset');
    }

    console.log(`Training Decision Tree on ${records.length} samples...`);

    this.featureNames = this.getFeatureNames();
    
    const features = records.map(r => this.extractFeatures(r));
    const labels = records.map(r => r.Traffic === 'Normal' ? 'Normal' : 'Anomaly');
    
    this.classes = [...new Set(labels)];
    this.root = this.buildTree(features, labels, 0);
    this.isTrained = true;

    console.log('Decision Tree training complete');
  }

  /**
   * Predict class for a single record
   */
  predict(record: TrafficRecord): PredictionResult {
    if (!this.isTrained || !this.root) {
      throw new Error('Model not trained. Call train() first.');
    }

    const features = this.extractFeatures(record);
    let node = this.root;

    while (node.feature !== undefined && node.threshold !== undefined) {
      const featureIdx = this.featureNames.indexOf(node.feature);
      if (featureIdx === -1) break;

      if (features[featureIdx] <= node.threshold) {
        if (!node.left) break;
        node = node.left;
      } else {
        if (!node.right) break;
        node = node.right;
      }
    }

    const label = node.label || 'Unknown';
    const probability = node.probability || 0.5;

    return {
      label,
      probability,
      isAnomaly: label !== 'Normal',
      confidence: probability,
    };
  }

  /**
   * Predict classes for multiple records
   */
  predictBatch(records: TrafficRecord[]): PredictionResult[] {
    return records.map(r => this.predict(r));
  }

  /**
   * Evaluate model on test data
   */
  evaluate(records: TrafficRecord[]): ModelMetrics {
    if (!this.isTrained) {
      throw new Error('Model not trained. Call train() first.');
    }

    let tp = 0, tn = 0, fp = 0, fn = 0;

    for (const record of records) {
      const prediction = this.predict(record);
      const actual = record.Traffic !== 'Normal';
      const predicted = prediction.isAnomaly;

      if (actual && predicted) tp++;
      else if (!actual && !predicted) tn++;
      else if (!actual && predicted) fp++;
      else fn++;
    }

    const accuracy = (tp + tn) / (tp + tn + fp + fn) || 0;
    const precision = tp / (tp + fp) || 0;
    const recall = tp / (tp + fn) || 0;
    const f1Score = 2 * (precision * recall) / (precision + recall) || 0;

    return {
      accuracy,
      precision,
      recall,
      f1Score,
      confusionMatrix: {
        truePositive: tp,
        trueNegative: tn,
        falsePositive: fp,
        falseNegative: fn,
      },
    };
  }

  /**
   * Get tree depth
   */
  getDepth(): number {
    if (!this.root) return 0;

    const calculateDepth = (node: TreeNode): number => {
      if (!node.left && !node.right) return 1;
      const leftDepth = node.left ? calculateDepth(node.left) : 0;
      const rightDepth = node.right ? calculateDepth(node.right) : 0;
      return 1 + Math.max(leftDepth, rightDepth);
    };

    return calculateDepth(this.root);
  }

  /**
   * Get tree structure for visualization
   */
  getTreeStructure(): TreeNode | null {
    return this.root;
  }

  /**
   * Check if model is trained
   */
  isModelTrained(): boolean {
    return this.isTrained;
  }

  /**
   * Get feature importances (based on information gain)
   */
  getFeatureImportances(): Map<string, number> {
    const importances = new Map<string, number>();
    this.featureNames.forEach(name => importances.set(name, 0));

    if (!this.root) return importances;

    const traverse = (node: TreeNode, samples: number) => {
      if (node.feature && node.samples) {
        const current = importances.get(node.feature) || 0;
        importances.set(node.feature, current + node.samples / samples);
      }
      if (node.left) traverse(node.left, samples);
      if (node.right) traverse(node.right, samples);
    };

    traverse(this.root, this.root.samples || 1);
    return importances;
  }
}

// Singleton instance for the traffic classifier
let trafficClassifier: DecisionTreeClassifier | null = null;

export function getTrafficClassifier(): DecisionTreeClassifier {
  if (!trafficClassifier) {
    trafficClassifier = new DecisionTreeClassifier({
      maxDepth: 12,
      minSamplesSplit: 5,
      minSamplesLeaf: 2,
    });
  }
  return trafficClassifier;
}

// Training state
let isTraining = false;
let trainingMetrics: ModelMetrics | null = null;

export function isClassifierTraining(): boolean {
  return isTraining;
}

export function getTrainingMetrics(): ModelMetrics | null {
  return trainingMetrics;
}

/**
 * Train classifier with dataset splitting
 */
export async function trainClassifierWithSplit(
  records: TrafficRecord[]
): Promise<{
  trainMetrics: ModelMetrics;
  validationMetrics: ModelMetrics;
  testMetrics: ModelMetrics;
}> {
  isTraining = true;
  
  try {
    console.log('Splitting dataset: 70% train, 15% validation, 15% test');
    
    // Split dataset
    const { train, validation, test } = splitDataset(records, 0.70, 0.15, 0.15);
    
    console.log(`Train: ${train.length}, Validation: ${validation.length}, Test: ${test.length}`);
    
    const classifier = getTrafficClassifier();
    
    // Train on training set
    classifier.train(train);
    
    // Evaluate on all sets
    const trainMetrics = classifier.evaluate(train);
    const validationMetrics = classifier.evaluate(validation);
    const testMetrics = classifier.evaluate(test);
    
    trainingMetrics = testMetrics;
    
    console.log('Training Metrics:', trainMetrics);
    console.log('Validation Metrics:', validationMetrics);
    console.log('Test Metrics:', testMetrics);
    
    return { trainMetrics, validationMetrics, testMetrics };
  } finally {
    isTraining = false;
  }
}


