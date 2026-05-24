import { useParams } from "wouter";
import { useListCorrespondence, useAddCorrespondence, getListCorrespondenceQueryKey, useAnalyzeProject } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Brain, MessageSquare, Mail, Video, FileText } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

const msgSchema = z.object({
  authorName: z.string().min(1, "Author required"),
  content: z.string().min(1, "Content required"),
  type: z.enum(["email", "slack", "meeting_note", "status_update", "blocker_report"]),
});

export default function Correspondence() {
  const params = useParams();
  const projectId = Number(params.id);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: messages, isLoading } = useListCorrespondence(projectId, {
    query: {
      enabled: !!projectId,
      queryKey: getListCorrespondenceQueryKey(projectId)
    }
  });

  const addMsg = useAddCorrespondence();
  const analyzeProject = useAnalyzeProject();

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const form = useForm<z.infer<typeof msgSchema>>({
    resolver: zodResolver(msgSchema),
    defaultValues: {
      authorName: "",
      content: "",
      type: "slack",
    },
  });

  const onSubmit = (values: z.infer<typeof msgSchema>) => {
    addMsg.mutate({ projectId, data: values as any }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCorrespondenceQueryKey(projectId) });
        setIsCreateOpen(false);
        form.reset();
      }
    });
  };

  const handleAnalyze = () => {
    analyzeProject.mutate({ projectId }, {
      onSuccess: (res) => {
        queryClient.invalidateQueries({ queryKey: getListCorrespondenceQueryKey(projectId) });
        toast({
          title: "Analysis Complete",
          description: `Analyzed ${res.analysedCount} communications. Found ${res.flaggedRisks.length} new risks.`,
        });
      }
    });
  };

  const getTypeIcon = (type: string) => {
    if (type === 'email') return Mail;
    if (type === 'slack') return MessageSquare;
    if (type === 'meeting_note') return Video;
    return FileText;
  };

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-10 w-48" /><Skeleton className="h-[400px]" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Signal Stream</h1>
          <p className="text-muted-foreground">Raw project communications and updates</p>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleAnalyze} disabled={analyzeProject.isPending} className="border-accent text-accent hover:bg-accent/10 hover:text-accent">
            <Brain className="w-4 h-4 mr-2" />
            {analyzeProject.isPending ? "Analyzing..." : "Analyze for Risks"}
          </Button>

          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2"/> Add Entry</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Log Communication</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField control={form.control} name="authorName" render={({ field }) => (
                    <FormItem><FormLabel>Author</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                  )} />
                  <FormField control={form.control} name="type" render={({ field }) => (
                    <FormItem><FormLabel>Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="slack">Slack</SelectItem>
                          <SelectItem value="email">Email</SelectItem>
                          <SelectItem value="meeting_note">Meeting Note</SelectItem>
                          <SelectItem value="status_update">Status Update</SelectItem>
                          <SelectItem value="blocker_report">Blocker Report</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="content" render={({ field }) => (
                    <FormItem><FormLabel>Content</FormLabel><FormControl><Textarea className="h-32" {...field} /></FormControl></FormItem>
                  )} />
                  <DialogFooter><Button type="submit" disabled={addMsg.isPending}>Save Entry</Button></DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
        {messages?.map(msg => {
          const Icon = getTypeIcon(msg.type);
          return (
            <div key={msg.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
              <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-background bg-muted text-muted-foreground shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                <Icon className="w-4 h-4" />
              </div>
              <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-border bg-card shadow-sm">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-sm text-foreground">{msg.authorName}</span>
                  <Badge variant="outline" className="text-[10px] font-mono capitalize">{msg.type.replace('_', ' ')}</Badge>
                </div>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{msg.content}</p>
                {msg.riskSignals && (
                  <div className="mt-3 pt-3 border-t border-border flex items-start gap-2 text-accent">
                    <Brain className="w-4 h-4 shrink-0 mt-0.5" />
                    <p className="text-xs font-mono">{msg.riskSignals}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
