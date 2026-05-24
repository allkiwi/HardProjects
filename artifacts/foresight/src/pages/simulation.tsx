import { useParams } from "wouter";
import { useSimulateProject, getSimulateProjectQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Brain, Activity, Clock, AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export default function Simulation() {
  const params = useParams();
  const projectId = Number(params.id);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: sim, isLoading, refetch, isRefetching } = useSimulateProject(projectId, {
    query: {
      enabled: !!projectId,
      queryKey: getSimulateProjectQueryKey(projectId)
    }
  });

  const handleSimulate = async () => {
    await refetch();
    toast({
      title: "Simulation Complete",
      description: "Monte Carlo analysis updated with latest signals.",
    });
  };

  if (isLoading && !isRefetching) {
    return <div className="space-y-4"><Skeleton className="h-10 w-48" /><Skeleton className="h-[400px]" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Outcome Simulation</h1>
          <p className="text-muted-foreground">Monte Carlo probabilistic forecasting</p>
        </div>
        <Button onClick={handleSimulate} disabled={isRefetching} className="bg-accent text-accent-foreground hover:bg-accent/90">
          <Activity className="w-4 h-4 mr-2" />
          {isRefetching ? "Simulating..." : "Run New Simulation"}
        </Button>
      </div>

      {sim ? (
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="md:col-span-2 bg-card border-border">
            <CardHeader>
              <CardTitle>Delivery Forecast</CardTitle>
              <CardDescription>Probable delivery dates based on current velocity and risk profile.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-8">
                {/* Timeline Visualization */}
                <div className="relative pt-8 pb-4">
                  <div className="absolute top-1/2 left-0 w-full h-2 bg-muted rounded-full -translate-y-1/2" />
                  <div className="absolute top-1/2 left-[50%] w-[40%] h-2 bg-accent/30 rounded-full -translate-y-1/2" />
                  <div className="absolute top-1/2 left-[50%] w-[25%] h-2 bg-accent/60 rounded-full -translate-y-1/2" />
                  
                  {/* Markers */}
                  <div className="absolute top-1/2 left-[50%] -translate-y-1/2 -translate-x-1/2 flex flex-col items-center">
                    <div className="w-4 h-4 rounded-full bg-accent border-4 border-background z-10" />
                    <span className="mt-2 text-xs font-mono font-bold text-accent">P50</span>
                    <span className="text-[10px] text-muted-foreground">{sim.p50Date ? new Date(sim.p50Date).toLocaleDateString() : 'N/A'}</span>
                  </div>
                  
                  <div className="absolute top-1/2 left-[75%] -translate-y-1/2 -translate-x-1/2 flex flex-col items-center">
                    <div className="w-4 h-4 rounded-full bg-orange-500 border-4 border-background z-10" />
                    <span className="mt-2 text-xs font-mono font-bold text-orange-500">P75</span>
                    <span className="text-[10px] text-muted-foreground">{sim.p75Date ? new Date(sim.p75Date).toLocaleDateString() : 'N/A'}</span>
                  </div>
                  
                  <div className="absolute top-1/2 left-[90%] -translate-y-1/2 -translate-x-1/2 flex flex-col items-center">
                    <div className="w-4 h-4 rounded-full bg-red-500 border-4 border-background z-10" />
                    <span className="mt-2 text-xs font-mono font-bold text-red-500">P90</span>
                    <span className="text-[10px] text-muted-foreground">{sim.p90Date ? new Date(sim.p90Date).toLocaleDateString() : 'N/A'}</span>
                  </div>
                </div>

                <div className="bg-muted/20 p-4 rounded-lg border border-border mt-12">
                  <div className="flex items-start gap-3">
                    <Brain className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                    <p className="text-sm leading-relaxed">{sim.narrative}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="bg-card">
              <CardContent className="pt-6">
                <div className="text-center mb-6">
                  <p className="text-sm text-muted-foreground font-mono uppercase mb-2">On-Time Confidence</p>
                  <p className={`text-6xl font-bold font-mono tracking-tighter ${(sim.onTimeConfidence || 0) > 70 ? 'text-green-500' : (sim.onTimeConfidence || 0) > 40 ? 'text-amber-500' : 'text-red-500'}`}>
                    {sim.onTimeConfidence}%
                  </p>
                </div>
                
                <div className="space-y-2 border-t border-border pt-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Delay Probability</span>
                    <span className="font-mono text-red-400">{sim.delayProbability}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Identified Bottlenecks</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {sim.bottlenecks.map((bn, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span className="text-muted-foreground leading-snug">{bn}</span>
                    </li>
                  ))}
                  {sim.bottlenecks.length === 0 && <p className="text-sm text-muted-foreground">No critical bottlenecks identified.</p>}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <Card className="bg-muted/10 border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <Activity className="w-10 h-10 text-muted-foreground mb-4 opacity-20" />
            <h3 className="text-lg font-semibold mb-2">No Simulation Data</h3>
            <p className="text-muted-foreground max-w-sm mb-6">Run a Monte Carlo simulation to forecast probable outcomes based on current project signals.</p>
            <Button onClick={handleSimulate} disabled={isRefetching}>Run Initial Simulation</Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
