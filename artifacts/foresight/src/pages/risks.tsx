import { useParams } from "wouter";
import { useListRisks, useCreateRisk, useUpdateRisk, getListRisksQueryKey, useAnalyzeProject } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Brain, AlertTriangle, ShieldAlert } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

const riskSchema = z.object({
  title: z.string().min(1, "Title required"),
  description: z.string().optional(),
  severity: z.enum(["low", "medium", "high", "critical"]),
  status: z.enum(["open", "monitoring", "mitigated", "resolved"]),
  mitigationPlan: z.string().optional()
});

export default function Risks() {
  const params = useParams();
  const projectId = Number(params.id);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: risks, isLoading } = useListRisks(projectId, {
    query: {
      enabled: !!projectId,
      queryKey: getListRisksQueryKey(projectId)
    }
  });

  const createRisk = useCreateRisk();
  const updateRisk = useUpdateRisk();
  const analyzeProject = useAnalyzeProject();

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const form = useForm<z.infer<typeof riskSchema>>({
    resolver: zodResolver(riskSchema),
    defaultValues: {
      title: "",
      description: "",
      severity: "medium",
      status: "open",
    },
  });

  const onSubmit = (values: z.infer<typeof riskSchema>) => {
    createRisk.mutate({ projectId, data: values as any }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListRisksQueryKey(projectId) });
        setIsCreateOpen(false);
        form.reset();
      }
    });
  };

  const handleAnalyze = () => {
    analyzeProject.mutate({ projectId }, {
      onSuccess: (res) => {
        queryClient.invalidateQueries({ queryKey: getListRisksQueryKey(projectId) });
        toast({
          title: "Analysis Complete",
          description: `Analyzed ${res.analysedCount} communications. Found ${res.flaggedRisks.length} new risks.`,
        });
      }
    });
  };

  const getSeverityColor = (sev: string) => {
    if (sev === 'critical') return "bg-red-500/10 text-red-500 border-red-500/20";
    if (sev === 'high') return "bg-orange-500/10 text-orange-500 border-orange-500/20";
    if (sev === 'medium') return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20";
    return "bg-blue-500/10 text-blue-500 border-blue-500/20";
  };

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-10 w-48" /><Skeleton className="h-[400px]" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Risk Register</h1>
          <p className="text-muted-foreground">Track and mitigate project threats</p>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleAnalyze} disabled={analyzeProject.isPending} className="border-accent text-accent hover:bg-accent/10 hover:text-accent">
            <Brain className="w-4 h-4 mr-2" />
            {analyzeProject.isPending ? "Analyzing..." : "Run AI Analysis"}
          </Button>

          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2"/> New Risk</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Log New Risk</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField control={form.control} name="title" render={({ field }) => (
                    <FormItem><FormLabel>Title</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="severity" render={({ field }) => (
                      <FormItem><FormLabel>Severity</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="critical">Critical</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="status" render={({ field }) => (
                      <FormItem><FormLabel>Status</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="open">Open</SelectItem>
                            <SelectItem value="monitoring">Monitoring</SelectItem>
                            <SelectItem value="mitigated">Mitigated</SelectItem>
                            <SelectItem value="resolved">Resolved</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="mitigationPlan" render={({ field }) => (
                    <FormItem><FormLabel>Mitigation Plan</FormLabel><FormControl><Textarea {...field} /></FormControl></FormItem>
                  )} />
                  <DialogFooter><Button type="submit" disabled={createRisk.isPending}>Save</Button></DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid gap-4">
        {risks?.map(risk => (
          <Card key={risk.id} className="bg-card">
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    {risk.detectedBy === 'ai' ? <Brain className="w-4 h-4 text-accent" /> : <ShieldAlert className="w-4 h-4 text-muted-foreground" />}
                    <h3 className="font-semibold text-lg">{risk.title}</h3>
                    <Badge variant="outline" className={`ml-2 text-[10px] uppercase font-mono ${getSeverityColor(risk.severity)}`}>{risk.severity}</Badge>
                    <Badge variant="outline" className="text-[10px] uppercase font-mono">{risk.status}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{risk.description || "No description provided."}</p>
                  
                  {risk.mitigationPlan && (
                    <div className="mt-4 bg-muted/30 p-3 rounded-md">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Mitigation Plan</p>
                      <p className="text-sm">{risk.mitigationPlan}</p>
                    </div>
                  )}
                </div>
                
                <Select value={risk.status} onValueChange={(val) => updateRisk.mutate({ projectId, riskId: risk.id, data: { status: val as any } }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListRisksQueryKey(projectId) }) })}>
                  <SelectTrigger className="w-[130px]"><SelectValue/></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="monitoring">Monitoring</SelectItem>
                    <SelectItem value="mitigated">Mitigated</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        ))}
        {risks?.length === 0 && (
          <div className="text-center py-12 bg-muted/10 rounded-lg border border-dashed">
            <p className="text-muted-foreground">No risks logged. Run an AI analysis to discover hidden threats.</p>
          </div>
        )}
      </div>
    </div>
  );
}
