import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Bell, Shield, RefreshCw, Mail, Smartphone, Clock, AlertTriangle, TreeDeciduous, Cpu, BarChart3, Brain, Network, Layers, Webhook, Send, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { useTrafficData } from "@/contexts/TrafficDataContext";
import { loadN8nConfig, saveN8nConfig, testN8nConnection, getAlertStats, type N8nConfig } from "@/services/n8nAlertService";

const SETTINGS_KEY = "ai-ids-settings";

const defaultSettings = {
  refreshInterval: 30,
  emailNotifications: true,
  pushNotifications: false,
  criticalAlerts: true,
  highAlerts: true,
  mediumAlerts: false,
  lowAlerts: false,
  threatThreshold: 75,
  anomalyThreshold: 80,
  theme: "dark",
  timezone: "utc",
  logRetention: "90",
};

export default function Settings() {
  const { 
    dtEnabled, dtTrained, dtMetrics, toggleDT, 
    mlEnabled, toggleML,
    distilBertEnabled, distilBertReady, distilBertStats, toggleDistilBert,
    deepLearningEnabled, deepLearningStats, toggleDeepLearning
  } = useTrafficData();
  
  // n8n configuration state
  const [n8nConfig, setN8nConfig] = useState<N8nConfig>(loadN8nConfig());
  const [n8nTestStatus, setN8nTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [n8nTestMessage, setN8nTestMessage] = useState('');
  const [alertStats, setAlertStats] = useState({ totalSent: 0, recentAlerts: 0 });
  
  // Load n8n config on mount
  useEffect(() => {
    setN8nConfig(loadN8nConfig());
    setAlertStats(getAlertStats());
  }, []);
  
  const [refreshInterval, setRefreshInterval] = useState(defaultSettings.refreshInterval);
  const [emailNotifications, setEmailNotifications] = useState(defaultSettings.emailNotifications);
  const [pushNotifications, setPushNotifications] = useState(defaultSettings.pushNotifications);
  const [criticalAlerts, setCriticalAlerts] = useState(defaultSettings.criticalAlerts);
  const [highAlerts, setHighAlerts] = useState(defaultSettings.highAlerts);
  const [mediumAlerts, setMediumAlerts] = useState(defaultSettings.mediumAlerts);
  const [lowAlerts, setLowAlerts] = useState(defaultSettings.lowAlerts);
  const [threatThreshold, setThreatThreshold] = useState([defaultSettings.threatThreshold]);
  const [anomalyThreshold, setAnomalyThreshold] = useState([defaultSettings.anomalyThreshold]);
  const [theme, setTheme] = useState(defaultSettings.theme);
  const [timezone, setTimezone] = useState(defaultSettings.timezone);
  const [logRetention, setLogRetention] = useState(defaultSettings.logRetention);

  // Load settings from localStorage on mount
  useEffect(() => {
    const savedSettings = localStorage.getItem(SETTINGS_KEY);
    if (savedSettings) {
      try {
        const settings = JSON.parse(savedSettings);
        setRefreshInterval(settings.refreshInterval ?? defaultSettings.refreshInterval);
        setEmailNotifications(settings.emailNotifications ?? defaultSettings.emailNotifications);
        setPushNotifications(settings.pushNotifications ?? defaultSettings.pushNotifications);
        setCriticalAlerts(settings.criticalAlerts ?? defaultSettings.criticalAlerts);
        setHighAlerts(settings.highAlerts ?? defaultSettings.highAlerts);
        setMediumAlerts(settings.mediumAlerts ?? defaultSettings.mediumAlerts);
        setLowAlerts(settings.lowAlerts ?? defaultSettings.lowAlerts);
        setThreatThreshold([settings.threatThreshold ?? defaultSettings.threatThreshold]);
        setAnomalyThreshold([settings.anomalyThreshold ?? defaultSettings.anomalyThreshold]);
        setTheme(settings.theme ?? defaultSettings.theme);
        setTimezone(settings.timezone ?? defaultSettings.timezone);
        setLogRetention(settings.logRetention ?? defaultSettings.logRetention);
      } catch (error) {
        console.error("Failed to load settings:", error);
      }
    }
  }, []);

  const handleSaveSettings = () => {
    const settings = {
      refreshInterval,
      emailNotifications,
      pushNotifications,
      criticalAlerts,
      highAlerts,
      mediumAlerts,
      lowAlerts,
      threatThreshold: threatThreshold[0],
      anomalyThreshold: anomalyThreshold[0],
      theme,
      timezone,
      logRetention,
    };
    
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    toast.success("Settings saved successfully", {
      description: "Your preferences have been updated",
    });
  };

  const handleResetSettings = () => {
    setRefreshInterval(defaultSettings.refreshInterval);
    setEmailNotifications(defaultSettings.emailNotifications);
    setPushNotifications(defaultSettings.pushNotifications);
    setCriticalAlerts(defaultSettings.criticalAlerts);
    setHighAlerts(defaultSettings.highAlerts);
    setMediumAlerts(defaultSettings.mediumAlerts);
    setLowAlerts(defaultSettings.lowAlerts);
    setThreatThreshold([defaultSettings.threatThreshold]);
    setAnomalyThreshold([defaultSettings.anomalyThreshold]);
    setTheme(defaultSettings.theme);
    setTimezone(defaultSettings.timezone);
    setLogRetention(defaultSettings.logRetention);
    
    localStorage.removeItem(SETTINGS_KEY);
    toast.info("Settings reset to defaults");
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h3 className="text-2xl font-bold text-foreground">Settings</h3>
          <p className="text-muted-foreground">Configure your AI-IDS dashboard preferences</p>
        </div>

        {/* Dashboard Settings */}
        <Card className="p-6 bg-card border-border">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <RefreshCw className="h-5 w-5 text-primary" />
              <h4 className="text-lg font-semibold text-foreground">Dashboard Settings</h4>
            </div>
            <Separator />

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="refresh-interval">Auto-Refresh Interval (seconds)</Label>
                <div className="flex items-center gap-4">
                  <Slider
                    id="refresh-interval"
                    min={10}
                    max={300}
                    step={10}
                    value={[refreshInterval]}
                    onValueChange={(value) => setRefreshInterval(value[0])}
                    className="flex-1"
                  />
                  <Badge variant="outline" className="w-16 justify-center">
                    {refreshInterval}s
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Current setting: Updates every {refreshInterval} seconds (30s recommended)
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="theme">Theme</Label>
                  <Select value={theme} onValueChange={setTheme}>
                    <SelectTrigger id="theme">
                      <SelectValue placeholder="Select theme" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dark">Dark</SelectItem>
                      <SelectItem value="light">Light</SelectItem>
                      <SelectItem value="system">System</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger id="timezone">
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="utc">UTC</SelectItem>
                      <SelectItem value="est">EST</SelectItem>
                      <SelectItem value="pst">PST</SelectItem>
                      <SelectItem value="cst">CST</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* ML & Decision Tree Settings */}
        <Card className="p-6 bg-card border-border">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <TreeDeciduous className="h-5 w-5 text-primary" />
              <h4 className="text-lg font-semibold text-foreground">Machine Learning Settings</h4>
            </div>
            <Separator />

            <div className="space-y-4">
              {/* Decision Tree Toggle */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <TreeDeciduous className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <Label htmlFor="dt-toggle" className="cursor-pointer">
                      Decision Tree Classifier
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      70/15/15 train/validation/test split
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {dtEnabled && (
                    <Badge variant={dtTrained ? "default" : "secondary"}>
                      {dtTrained ? "Trained" : "Training..."}
                    </Badge>
                  )}
                  <Switch
                    id="dt-toggle"
                    checked={dtEnabled}
                    onCheckedChange={toggleDT}
                  />
                </div>
              </div>

              {/* Decision Tree Metrics */}
              {dtEnabled && dtTrained && dtMetrics && (
                <div className="p-4 rounded-lg bg-background/50 space-y-4">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold">Model Performance</span>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4">
                    {/* Training Metrics */}
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground font-medium">Training (70%)</p>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span>Accuracy</span>
                          <span className="font-mono">{(dtMetrics.train.accuracy * 100).toFixed(1)}%</span>
                        </div>
                        <Progress value={dtMetrics.train.accuracy * 100} className="h-1.5" />
                      </div>
                      <div className="flex justify-between text-xs">
                        <span>F1 Score</span>
                        <span className="font-mono">{(dtMetrics.train.f1Score * 100).toFixed(1)}%</span>
                      </div>
                    </div>

                    {/* Validation Metrics */}
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground font-medium">Validation (15%)</p>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span>Accuracy</span>
                          <span className="font-mono">{(dtMetrics.validation.accuracy * 100).toFixed(1)}%</span>
                        </div>
                        <Progress value={dtMetrics.validation.accuracy * 100} className="h-1.5" />
                      </div>
                      <div className="flex justify-between text-xs">
                        <span>F1 Score</span>
                        <span className="font-mono">{(dtMetrics.validation.f1Score * 100).toFixed(1)}%</span>
                      </div>
                    </div>

                    {/* Test Metrics */}
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground font-medium">Test (15%)</p>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span>Accuracy</span>
                          <span className="font-mono">{(dtMetrics.test.accuracy * 100).toFixed(1)}%</span>
                        </div>
                        <Progress value={dtMetrics.test.accuracy * 100} className="h-1.5" />
                      </div>
                      <div className="flex justify-between text-xs">
                        <span>F1 Score</span>
                        <span className="font-mono">{(dtMetrics.test.f1Score * 100).toFixed(1)}%</span>
                      </div>
                    </div>
                  </div>

                  {/* Confusion Matrix */}
                  <div className="pt-2">
                    <p className="text-xs text-muted-foreground font-medium mb-2">Test Confusion Matrix</p>
                    <div className="grid grid-cols-2 gap-2 text-xs max-w-[200px]">
                      <div className="p-2 rounded bg-success/20 text-center">
                        <div className="font-mono font-bold text-success">{dtMetrics.test.confusionMatrix.trueNegative}</div>
                        <div className="text-muted-foreground">TN</div>
                      </div>
                      <div className="p-2 rounded bg-destructive/20 text-center">
                        <div className="font-mono font-bold text-destructive">{dtMetrics.test.confusionMatrix.falsePositive}</div>
                        <div className="text-muted-foreground">FP</div>
                      </div>
                      <div className="p-2 rounded bg-destructive/20 text-center">
                        <div className="font-mono font-bold text-destructive">{dtMetrics.test.confusionMatrix.falseNegative}</div>
                        <div className="text-muted-foreground">FN</div>
                      </div>
                      <div className="p-2 rounded bg-success/20 text-center">
                        <div className="font-mono font-bold text-success">{dtMetrics.test.confusionMatrix.truePositive}</div>
                        <div className="text-muted-foreground">TP</div>
                      </div>
                    </div>
                  </div>

                  {/* Additional Metrics */}
                  <div className="grid grid-cols-2 gap-4 pt-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Precision</span>
                      <span className="font-mono">{(dtMetrics.test.precision * 100).toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Recall</span>
                      <span className="font-mono">{(dtMetrics.test.recall * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
              )}

              <Separator />

              {/* DistilBERT Toggle */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Brain className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <Label htmlFor="distilbert-toggle" className="cursor-pointer">
                      DistilBERT Text Classification
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Transformer-based text classification (runs after Decision Tree)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {distilBertEnabled && (
                    <Badge variant={distilBertReady ? "default" : "secondary"} className="bg-purple-500">
                      {distilBertReady ? "Ready" : "Loading..."}
                    </Badge>
                  )}
                  <Switch
                    id="distilbert-toggle"
                    checked={distilBertEnabled}
                    onCheckedChange={toggleDistilBert}
                  />
                </div>
              </div>

              {/* DistilBERT Info */}
              {distilBertEnabled && (
                <div className="p-4 rounded-lg bg-purple-500/10 border border-purple-500/20 space-y-3">
                  <div className="flex items-center gap-2">
                    <Brain className="h-4 w-4 text-purple-500" />
                    <span className="text-sm font-semibold text-purple-500">DistilBERT Pipeline</span>
                  </div>
                  
                  <p className="text-xs text-muted-foreground">
                    Converts traffic features to natural language descriptions and uses DistilBERT 
                    (distilbert-base-uncased-finetuned-sst-2-english) for sentiment-based classification.
                  </p>

                  {distilBertReady && distilBertStats && (
                    <div className="grid grid-cols-2 gap-4 pt-2">
                      <div className="p-2 rounded bg-background/50">
                        <p className="text-xs text-muted-foreground">Classifications</p>
                        <p className="text-lg font-bold font-mono">{distilBertStats.classificationsRun}</p>
                      </div>
                      <div className="p-2 rounded bg-background/50">
                        <p className="text-xs text-muted-foreground">Avg Time</p>
                        <p className="text-lg font-bold font-mono">
                          {distilBertStats.avgProcessingTime > 0 
                            ? `${distilBertStats.avgProcessingTime.toFixed(0)}ms` 
                            : '-'}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="text-xs text-muted-foreground pt-2 border-t border-purple-500/20">
                    <p className="font-semibold mb-1">Detection Pipeline Order:</p>
                    <ol className="list-decimal list-inside space-y-0.5">
                      <li className={dtEnabled ? "text-success" : "text-muted-foreground"}>
                        Decision Tree (fast classification)
                      </li>
                      <li className="text-purple-500">
                        DistilBERT (text-based analysis)
                      </li>
                      <li className={mlEnabled ? "text-primary" : "text-muted-foreground"}>
                        Full ML Model (deep analysis)
                      </li>
                      <li>Rule-based fallback</li>
                    </ol>
                  </div>
                </div>
              )}

              <Separator />

              {/* Deep Learning (CNN + LSTM) Toggle */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Network className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <Label htmlFor="dl-toggle" className="cursor-pointer">
                      Deep Learning (CNN + LSTM)
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Hybrid ensemble: CNN for spatial patterns, LSTM for temporal sequences
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {deepLearningEnabled && (
                    <Badge className="bg-cyan-500">Active</Badge>
                  )}
                  <Switch
                    id="dl-toggle"
                    checked={deepLearningEnabled}
                    onCheckedChange={toggleDeepLearning}
                  />
                </div>
              </div>

              {/* Deep Learning Info */}
              {deepLearningEnabled && (
                <div className="p-4 rounded-lg bg-cyan-500/10 border border-cyan-500/20 space-y-4">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-cyan-500" />
                    <span className="text-sm font-semibold text-cyan-500">CNN + LSTM Ensemble</span>
                  </div>

                  {/* Architecture Description */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 rounded bg-background/50">
                      <p className="text-xs font-semibold text-cyan-500 mb-2">🔲 CNN (Spatial)</p>
                      <ul className="text-xs text-muted-foreground space-y-1">
                        <li>• Conv1D: 8 filters</li>
                        <li>• MaxPooling</li>
                        <li>• Conv1D: 16 filters</li>
                        <li>• Global Average Pooling</li>
                        <li>• Dense: 32 neurons</li>
                      </ul>
                    </div>
                    <div className="p-3 rounded bg-background/50">
                      <p className="text-xs font-semibold text-cyan-500 mb-2">🔄 LSTM (Temporal)</p>
                      <ul className="text-xs text-muted-foreground space-y-1">
                        <li>• 32 hidden units</li>
                        <li>• Forget Gate</li>
                        <li>• Input Gate</li>
                        <li>• Output Gate</li>
                        <li>• Sequence length: 10</li>
                      </ul>
                    </div>
                  </div>

                  {/* Metrics */}
                  {deepLearningStats.metrics.totalPredictions > 0 && (
                    <div className="grid grid-cols-3 gap-3 pt-2">
                      <div className="p-2 rounded bg-background/50 text-center">
                        <p className="text-xs text-muted-foreground">Predictions</p>
                        <p className="text-lg font-bold font-mono text-cyan-500">
                          {deepLearningStats.metrics.totalPredictions}
                        </p>
                      </div>
                      <div className="p-2 rounded bg-background/50 text-center">
                        <p className="text-xs text-muted-foreground">Avg Time</p>
                        <p className="text-lg font-bold font-mono text-cyan-500">
                          {deepLearningStats.metrics.avgProcessingTime.toFixed(1)}ms
                        </p>
                      </div>
                      <div className="p-2 rounded bg-background/50 text-center">
                        <p className="text-xs text-muted-foreground">Ensemble</p>
                        <p className="text-sm font-bold text-cyan-500">
                          CNN 35% + LSTM 35% + Rules 30%
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="text-xs text-muted-foreground pt-2 border-t border-cyan-500/20">
                    <p className="font-semibold mb-1">Detection Capabilities:</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-cyan-500">CNN detects:</p>
                        <ul className="list-disc list-inside">
                          <li>High volume patterns</li>
                          <li>Port anomalies</li>
                          <li>Data exfiltration</li>
                        </ul>
                      </div>
                      <div>
                        <p className="text-cyan-500">LSTM detects:</p>
                        <ul className="list-disc list-inside">
                          <li>Traffic spikes</li>
                          <li>Sustained attacks</li>
                          <li>Evasion patterns</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <Separator />

              {/* ML Toggle */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Cpu className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <Label htmlFor="ml-toggle" className="cursor-pointer">
                      Full ML Anomaly Detection
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Deep analysis with full HuggingFace model (~21MB)
                    </p>
                  </div>
                </div>
                <Switch
                  id="ml-toggle"
                  checked={mlEnabled}
                  onCheckedChange={toggleML}
                />
              </div>

              {mlEnabled && (
                <div className="p-3 rounded-lg bg-warning/10 border border-warning/20">
                  <p className="text-xs text-warning">
                    ⚠️ Full ML mode requires downloading a large WASM runtime. For better performance, 
                    use Decision Tree + CNN/LSTM + DistilBERT which provides excellent classification without heavy dependencies.
                  </p>
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Notification Settings */}
        <Card className="p-6 bg-card border-border">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Bell className="h-5 w-5 text-primary" />
              <h4 className="text-lg font-semibold text-foreground">Notification Settings</h4>
            </div>
            <Separator />

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <Label htmlFor="email-notifications" className="cursor-pointer">
                      Email Notifications
                    </Label>
                    <p className="text-xs text-muted-foreground">Receive alerts via email</p>
                  </div>
                </div>
                <Switch
                  id="email-notifications"
                  checked={emailNotifications}
                  onCheckedChange={setEmailNotifications}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Smartphone className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <Label htmlFor="push-notifications" className="cursor-pointer">
                      Push Notifications
                    </Label>
                    <p className="text-xs text-muted-foreground">Browser push notifications</p>
                  </div>
                </div>
                <Switch
                  id="push-notifications"
                  checked={pushNotifications}
                  onCheckedChange={setPushNotifications}
                />
              </div>

              <Separator />

              <div>
                <Label className="text-sm font-semibold">Alert Severity Filters</Label>
                <p className="text-xs text-muted-foreground mb-3">Choose which severity levels trigger notifications</p>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="destructive">Critical</Badge>
                      <span className="text-sm text-muted-foreground">Immediate action required</span>
                    </div>
                    <Switch checked={criticalAlerts} onCheckedChange={setCriticalAlerts} />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="default">High</Badge>
                      <span className="text-sm text-muted-foreground">Urgent attention needed</span>
                    </div>
                    <Switch checked={highAlerts} onCheckedChange={setHighAlerts} />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">Medium</Badge>
                      <span className="text-sm text-muted-foreground">Monitor closely</span>
                    </div>
                    <Switch checked={mediumAlerts} onCheckedChange={setMediumAlerts} />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">Low</Badge>
                      <span className="text-sm text-muted-foreground">Informational</span>
                    </div>
                    <Switch checked={lowAlerts} onCheckedChange={setLowAlerts} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Webhook Email Alert Integration (Make, n8n, Zapier, etc.) */}
        <Card className="p-6 bg-card border-border">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Webhook className="h-5 w-5 text-primary" />
              <h4 className="text-lg font-semibold text-foreground">Webhook Email Alerts</h4>
              {n8nConfig.enabled && (
                <Badge className="bg-green-500">Active</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Compatible with Make (Integromat), n8n, Zapier, Power Automate, and more
            </p>
            <Separator />

            <div className="space-y-4">
              {/* Enable/Disable Webhook Alerts */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Send className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <Label htmlFor="n8n-enabled" className="cursor-pointer">
                      Enable Webhook Alerts
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Send threat alerts to webhook for email notifications
                    </p>
                  </div>
                </div>
                <Switch
                  id="n8n-enabled"
                  checked={n8nConfig.enabled}
                  onCheckedChange={(enabled) => {
                    const newConfig = { ...n8nConfig, enabled };
                    setN8nConfig(newConfig);
                    saveN8nConfig(newConfig);
                    toast.success(enabled ? "Webhook alerts enabled" : "Webhook alerts disabled");
                  }}
                />
              </div>

              {/* Webhook URL */}
              <div className="space-y-2">
                <Label htmlFor="webhook-url">Webhook URL</Label>
                <div className="flex gap-2">
                  <Input
                    id="webhook-url"
                    type="url"
                    placeholder="https://hook.make.com/... or n8n/zapier webhook"
                    value={n8nConfig.webhookUrl}
                    onChange={(e) => {
                      const newConfig = { ...n8nConfig, webhookUrl: e.target.value };
                      setN8nConfig(newConfig);
                    }}
                    onBlur={() => saveN8nConfig(n8nConfig)}
                    className="flex-1"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!n8nConfig.webhookUrl || n8nTestStatus === 'testing'}
                    onClick={async () => {
                      setN8nTestStatus('testing');
                      setN8nTestMessage('');
                      const result = await testN8nConnection(n8nConfig.webhookUrl);
                      setN8nTestStatus(result.success ? 'success' : 'error');
                      setN8nTestMessage(result.message);
                      if (result.success) {
                        toast.success("Webhook connection successful!");
                      } else {
                        toast.error(`Connection failed: ${result.message}`);
                      }
                    }}
                  >
                    {n8nTestStatus === 'testing' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : n8nTestStatus === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                    ) : n8nTestStatus === 'error' ? (
                      <XCircle className="h-4 w-4 text-red-500" />
                    ) : (
                      "Test"
                    )}
                  </Button>
                </div>
                {n8nTestMessage && (
                  <p className={`text-xs ${n8nTestStatus === 'success' ? 'text-green-500' : 'text-red-500'}`}>
                    {n8nTestMessage}
                  </p>
                )}
              </div>

              {/* Recipient Email */}
              <div className="space-y-2">
                <Label htmlFor="recipient-email">Recipient Email</Label>
                <Input
                  id="recipient-email"
                  type="email"
                  placeholder="alerts@yourcompany.com"
                  value={n8nConfig.recipientEmail}
                  onChange={(e) => {
                    const newConfig = { ...n8nConfig, recipientEmail: e.target.value };
                    setN8nConfig(newConfig);
                  }}
                  onBlur={() => saveN8nConfig(n8nConfig)}
                />
                <p className="text-xs text-muted-foreground">
                  Email address to receive alert notifications
                </p>
              </div>

              <Separator />

              {/* Alert Severity Filters for n8n */}
              <div>
                <Label className="text-sm font-semibold">Alert Severity Filters</Label>
                <p className="text-xs text-muted-foreground mb-3">
                  Choose which severity levels trigger n8n email alerts
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center justify-between p-2 rounded bg-background/50">
                    <div className="flex items-center gap-2">
                      <Badge variant="destructive" className="text-xs">Critical</Badge>
                    </div>
                    <Switch 
                      checked={n8nConfig.sendOnCritical} 
                      onCheckedChange={(checked) => {
                        const newConfig = { ...n8nConfig, sendOnCritical: checked };
                        setN8nConfig(newConfig);
                        saveN8nConfig(newConfig);
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-2 rounded bg-background/50">
                    <div className="flex items-center gap-2">
                      <Badge variant="default" className="text-xs">High</Badge>
                    </div>
                    <Switch 
                      checked={n8nConfig.sendOnHigh}
                      onCheckedChange={(checked) => {
                        const newConfig = { ...n8nConfig, sendOnHigh: checked };
                        setN8nConfig(newConfig);
                        saveN8nConfig(newConfig);
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-2 rounded bg-background/50">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">Medium</Badge>
                    </div>
                    <Switch 
                      checked={n8nConfig.sendOnMedium}
                      onCheckedChange={(checked) => {
                        const newConfig = { ...n8nConfig, sendOnMedium: checked };
                        setN8nConfig(newConfig);
                        saveN8nConfig(newConfig);
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-2 rounded bg-background/50">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">Low</Badge>
                    </div>
                    <Switch 
                      checked={n8nConfig.sendOnLow}
                      onCheckedChange={(checked) => {
                        const newConfig = { ...n8nConfig, sendOnLow: checked };
                        setN8nConfig(newConfig);
                        saveN8nConfig(newConfig);
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Advanced Settings */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Include Detailed Analysis</Label>
                    <p className="text-xs text-muted-foreground">
                      Include detected patterns and temporal anomalies in email
                    </p>
                  </div>
                  <Switch 
                    checked={n8nConfig.includeDetails}
                    onCheckedChange={(checked) => {
                      const newConfig = { ...n8nConfig, includeDetails: checked };
                      setN8nConfig(newConfig);
                      saveN8nConfig(newConfig);
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Alert Cooldown</Label>
                    <Badge variant="outline">{n8nConfig.cooldownMinutes} min</Badge>
                  </div>
                  <Slider
                    min={1}
                    max={30}
                    step={1}
                    value={[n8nConfig.cooldownMinutes]}
                    onValueChange={(value) => {
                      const newConfig = { ...n8nConfig, cooldownMinutes: value[0] };
                      setN8nConfig(newConfig);
                      saveN8nConfig(newConfig);
                    }}
                  />
                  <p className="text-xs text-muted-foreground">
                    Prevent duplicate alerts for the same threat within this period
                  </p>
                </div>
              </div>

              {/* Stats */}
              {n8nConfig.enabled && (
                <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Alerts sent (session)</span>
                    <span className="font-mono font-bold text-green-500">{alertStats.totalSent}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm mt-1">
                    <span className="text-muted-foreground">Recent alerts (5 min)</span>
                    <span className="font-mono font-bold text-green-500">{alertStats.recentAlerts}</span>
                  </div>
                </div>
              )}

              {/* Setup Instructions */}
              <div className="p-4 rounded-lg bg-muted/50 border border-border space-y-4">
                <div>
                  <p className="text-xs font-semibold text-foreground mb-2">🟣 Make (Integromat) Setup:</p>
                  <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
                    <li>Create a new Scenario in Make</li>
                    <li>Add <strong>Webhooks → Custom webhook</strong> as trigger</li>
                    <li>Click "Add" to create webhook, copy the URL</li>
                    <li>Add <strong>Email → Send an email</strong> module</li>
                    <li>Map fields: To = <code>recipientEmail</code>, Subject = <code>subject</code></li>
                    <li>For HTML body, use <code>htmlBody</code> field</li>
                    <li>Turn on the scenario and paste URL above</li>
                  </ol>
                </div>
                
                <Separator />
                
                <div>
                  <p className="text-xs font-semibold text-foreground mb-2">🟢 n8n Setup:</p>
                  <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
                    <li>Create a new workflow in n8n</li>
                    <li>Add a <strong>Webhook</strong> trigger node</li>
                    <li>Add an <strong>Email</strong> node (Gmail, SMTP, etc.)</li>
                    <li>Configure email template using webhook data</li>
                    <li>Copy the webhook URL and paste it above</li>
                  </ol>
                </div>

                <Separator />

                <div>
                  <p className="text-xs font-semibold text-foreground mb-2">🟠 Zapier Setup:</p>
                  <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
                    <li>Create a new Zap</li>
                    <li>Choose <strong>Webhooks by Zapier → Catch Hook</strong></li>
                    <li>Copy the webhook URL</li>
                    <li>Add <strong>Email by Zapier</strong> or Gmail action</li>
                    <li>Map the fields from the webhook data</li>
                  </ol>
                </div>

                <div className="pt-2 text-xs text-muted-foreground">
                  <p className="font-semibold">📦 Webhook Payload Fields:</p>
                  <code className="block bg-background/50 p-2 rounded mt-1 text-[10px]">
                    subject, severity, type, timestamp, source, target,
                    description, anomalyScore, recipientEmail, htmlBody
                  </code>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Security Thresholds */}
        <Card className="p-6 bg-card border-border">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-primary" />
              <h4 className="text-lg font-semibold text-foreground">Security Thresholds</h4>
            </div>
            <Separator />

            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="threat-threshold">Threat Detection Threshold</Label>
                  <Badge variant="outline">{threatThreshold[0]}%</Badge>
                </div>
                <Slider
                  id="threat-threshold"
                  min={50}
                  max={100}
                  step={5}
                  value={threatThreshold}
                  onValueChange={setThreatThreshold}
                />
                <p className="text-xs text-muted-foreground">
                  Confidence level required to classify traffic as a threat
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="anomaly-threshold">Anomaly Detection Threshold</Label>
                  <Badge variant="outline">{anomalyThreshold[0]}%</Badge>
                </div>
                <Slider
                  id="anomaly-threshold"
                  min={50}
                  max={100}
                  step={5}
                  value={anomalyThreshold}
                  onValueChange={setAnomalyThreshold}
                />
                <p className="text-xs text-muted-foreground">
                  Deviation from baseline required to trigger anomaly alert
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Data Retention */}
        <Card className="p-6 bg-card border-border">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-primary" />
              <h4 className="text-lg font-semibold text-foreground">Data Retention</h4>
            </div>
            <Separator />

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="log-retention">Log Retention Period</Label>
                <Select value={logRetention} onValueChange={setLogRetention}>
                  <SelectTrigger id="log-retention">
                    <SelectValue placeholder="Select period" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">30 days</SelectItem>
                    <SelectItem value="90">90 days</SelectItem>
                    <SelectItem value="180">180 days</SelectItem>
                    <SelectItem value="365">1 year</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  How long to keep security logs and incident records
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Action Buttons */}
        <div className="flex items-center gap-4">
          <Button onClick={handleSaveSettings} className="flex-1 sm:flex-initial">
            <Shield className="h-4 w-4 mr-2" />
            Save Settings
          </Button>
          <Button onClick={handleResetSettings} variant="outline">
            Reset to Defaults
          </Button>
        </div>
      </div>
    </DashboardLayout>
  );
}
