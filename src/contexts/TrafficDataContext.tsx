import { createContext, useContext, useState, useEffect, ReactNode, useRef } from "react";
import { getTrafficData, ProcessedTrafficData } from "@/services/trafficDataService";
import { toast } from "@/hooks/use-toast";

interface TrafficDataContextType {
  trafficData: ProcessedTrafficData;
  lastUpdated: Date;
  isRefreshing: boolean;
  refreshData: () => void;
}

const TrafficDataContext = createContext<TrafficDataContextType | undefined>(undefined);

export function TrafficDataProvider({ children }: { children: ReactNode }) {
  const [trafficData, setTrafficData] = useState<ProcessedTrafficData | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const previousThreatsRef = useRef<Set<string>>(new Set());
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Initialize audio element
    audioRef.current = new Audio('/alert-sound.mp3');
    audioRef.current.volume = 0.5;
  }, []);

  // Fixed: Implement refreshData function properly
  const refreshData = async () => {
    try {
      setIsRefreshing(true);
      const newData = await getTrafficData();
      setTrafficData(newData);
      setLastUpdated(new Date());
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error fetching traffic data",
        description: error instanceof Error ? error.message : 'An unknown error occurred',
      });
    } finally {
      setIsRefreshing(false);
    }
  }

  useEffect(() => {
    // Initialize with ML-based data
    refreshData().catch(console.error);
  }, []);

  useEffect(() => {
    // Auto-refresh every 30 seconds
    const intervalId = setInterval(() => {
      refreshData().catch(console.error);
    }, 30000); // 30 seconds

    return () => clearInterval(intervalId);
  }, []);

  // Show loading state while initializing
  if (!trafficData) {
    return <div>Initializing ML-based anomaly detection...</div>;
  }

  return (
    <TrafficDataContext.Provider value={{ trafficData, lastUpdated, isRefreshing, refreshData }}>
      {children}
    </TrafficDataContext.Provider>
  );
}

export function useTrafficData() {
  const context = useContext(TrafficDataContext);
  if (context === undefined) {
    throw new Error("useTrafficData must be used within a TrafficDataProvider");
  }
  return context;
}
