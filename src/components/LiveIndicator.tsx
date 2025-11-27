import { RefreshCw, Cpu, Zap, TreeDeciduous, Brain, Network } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useTrafficData } from "@/contexts/TrafficDataContext";
import { cn } from "@/lib/utils";

export function LiveIndicator() {
  const {
    lastUpdated,
    isRefreshing,
    refreshData,
    mlEnabled,
    toggleML,
    dtEnabled,
    dtTrained,
    toggleDT,
    distilBertEnabled,
    distilBertReady,
    toggleDistilBert,
    deepLearningEnabled,
    toggleDeepLearning
  } = useTrafficData();

  return (
    <div className="flex items-center gap-2 text-sm flex-wrap">
      {/* Decision Tree Toggle */}
      <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-background/50 border border-border">
        <TreeDeciduous className={cn("h-3.5 w-3.5", dtEnabled && dtTrained && "text-success")} />
        <Switch
          checked={dtEnabled}
          onCheckedChange={toggleDT}
          className="data-[state=checked]:bg-success scale-75"
        />
        <span className="text-[10px] text-muted-foreground">DT</span>
        {dtEnabled && (
          <Badge variant={dtTrained ? "default" : "secondary"} className="text-[9px] px-1 py-0 h-3.5">
            {dtTrained ? "✓" : "..."}
          </Badge>
        )}
      </div>

      {/* Deep Learning (CNN+LSTM) Toggle */}
      <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-background/50 border border-border">
        <Network className={cn("h-3.5 w-3.5", deepLearningEnabled && "text-cyan-500")} />
        <Switch
          checked={deepLearningEnabled}
          onCheckedChange={toggleDeepLearning}
          className="data-[state=checked]:bg-cyan-500 scale-75"
        />
        <span className="text-[10px] text-muted-foreground">DL</span>
        {deepLearningEnabled && (
          <Badge className="text-[9px] px-1 py-0 h-3.5 bg-cyan-500">
            CNN+LSTM
          </Badge>
        )}
      </div>

      {/* DistilBERT Toggle */}
      <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-background/50 border border-border">
        <Brain className={cn("h-3.5 w-3.5", distilBertEnabled && distilBertReady && "text-purple-500")} />
        <Switch
          checked={distilBertEnabled}
          onCheckedChange={toggleDistilBert}
          className="data-[state=checked]:bg-purple-500 scale-75"
        />
        <span className="text-[10px] text-muted-foreground">BERT</span>
        {distilBertEnabled && (
          <Badge 
            variant={distilBertReady ? "default" : "secondary"} 
            className={cn("text-[9px] px-1 py-0 h-3.5", distilBertReady && "bg-purple-500")}
          >
            {distilBertReady ? "✓" : "..."}
          </Badge>
        )}
      </div>

      {/* ML Toggle */}
      <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-background/50 border border-border">
        <Zap className={cn("h-3.5 w-3.5", mlEnabled && "text-warning")} />
        <Switch
          checked={mlEnabled}
          onCheckedChange={toggleML}
          className="data-[state=checked]:bg-primary scale-75"
        />
        <Cpu className={cn("h-3.5 w-3.5", mlEnabled && "text-primary")} />
        <span className="text-[10px] text-muted-foreground">ML</span>
      </div>

      {/* Live Status */}
      <div className="flex items-center gap-1.5">
        <div className={cn(
          "h-2 w-2 rounded-full",
          isRefreshing ? "bg-warning animate-pulse" : "bg-success animate-pulse"
        )} />
        <span className="text-xs text-muted-foreground">
          {isRefreshing ? "..." : "Live"}
        </span>
      </div>

      {/* Refresh Button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={refreshData}
        disabled={isRefreshing}
        className="h-7 w-7 p-0"
      >
        <RefreshCw className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")} />
      </Button>

      {/* Last Updated */}
      <span className="text-[10px] text-muted-foreground">
        {lastUpdated.toLocaleTimeString()}
      </span>
    </div>
  );
}