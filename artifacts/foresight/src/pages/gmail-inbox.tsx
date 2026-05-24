import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Mail, RefreshCw, Zap, CheckCircle, Clock, AlertCircle, Inbox } from "lucide-react";
import { useListProjects } from "@workspace/api-client-react";
import { useAuth } from "@clerk/react";

interface EmailItem {
  id: number;
  gmailMessageId: string;
  subject: string | null;
  fromEmail: string | null;
  fromName: string | null;
  snippet: string | null;
  receivedAt: string | null;
  aiProcessed: number;
  extractedTasks: string | null;
  projectId: number | null;
}

interface GmailStatus {
  connected: boolean;
  email: string | null;
}

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function GmailInbox() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { getToken } = useAuth();
  const [selectedProject, setSelectedProject] = useState<Record<number, string>>({});

  const apiFetch = useCallback(async (path: string, opts?: RequestInit) => {
    const token = await getToken();
    const res = await fetch(`${BASE}${path}`, {
      credentials: "include",
      ...opts,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(opts?.headers ?? {}),
      },
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  }, [getToken]);

  const { data: status, isLoading: statusLoading } = useQuery<GmailStatus>({
    queryKey: ["gmail-status"],
    queryFn: () => apiFetch("/api/gmail/status"),
  });

  const { data: emails = [], isLoading: emailsLoading, refetch: refetchEmails } = useQuery<EmailItem[]>({
    queryKey: ["gmail-emails"],
    queryFn: () => apiFetch("/api/gmail/emails"),
    enabled: status?.connected === true,
  });

  const { data: projectsData } = useListProjects();
  const projects = projectsData ?? [];

  const connectMutation = useMutation({
    mutationFn: () => apiFetch("/api/gmail/auth-url"),
    onSuccess: (data: { url: string }) => {
      window.location.href = data.url;
    },
  });

  const syncMutation = useMutation({
    mutationFn: () => apiFetch("/api/gmail/sync", { method: "POST" }),
    onSuccess: (data: { synced: number }) => {
      toast({ title: `Synced ${data.synced} new emails` });
      qc.invalidateQueries({ queryKey: ["gmail-emails"] });
    },
    onError: () => toast({ title: "Sync failed", variant: "destructive" }),
  });

  const extractMutation = useMutation({
    mutationFn: ({ emailId, projectId }: { emailId: number; projectId?: number }) =>
      apiFetch(`/api/gmail/extract-tasks/${emailId}`, {
        method: "POST",
        body: JSON.stringify({ projectId }),
      }),
    onSuccess: (data: { tasks: any[] }, vars) => {
      toast({ title: `Extracted ${data.tasks.length} task(s) from email` });
      qc.invalidateQueries({ queryKey: ["gmail-emails"] });
    },
    onError: () => toast({ title: "Extraction failed", variant: "destructive" }),
  });

  if (statusLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!status?.connected) {
    return (
      <div className="max-w-lg mx-auto mt-24 text-center space-y-6">
        <div className="flex justify-center">
          <div className="rounded-full bg-primary/10 p-6">
            <Mail className="w-12 h-12 text-primary" />
          </div>
        </div>
        <div>
          <h1 className="text-2xl font-bold">Connect your Gmail</h1>
          <p className="text-muted-foreground mt-2">
            Sync your inbox and let AI extract action items and tasks automatically from your emails.
          </p>
        </div>
        <Button
          size="lg"
          onClick={() => connectMutation.mutate()}
          disabled={connectMutation.isPending}
          className="gap-2"
        >
          <Mail className="w-4 h-4" />
          {connectMutation.isPending ? "Redirecting…" : "Connect Gmail"}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Inbox className="w-6 h-6 text-primary" />
            Gmail Inbox
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Connected as <span className="font-medium text-foreground">{status.email}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending}
            className="gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${syncMutation.isPending ? "animate-spin" : ""}`} />
            {syncMutation.isPending ? "Syncing…" : "Sync"}
          </Button>
        </div>
      </div>

      {emailsLoading && (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
        </div>
      )}

      {!emailsLoading && emails.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center h-48 gap-3 text-muted-foreground">
            <Inbox className="w-8 h-8" />
            <p>No emails synced yet. Click "Sync" to fetch your latest inbox.</p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {emails.map((email) => {
          const tasks = email.extractedTasks ? JSON.parse(email.extractedTasks) : [];
          const projId = selectedProject[email.id];

          return (
            <Card key={email.id} className="border border-border hover:border-primary/40 transition-colors">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-sm font-semibold truncate">
                      {email.subject || "(No subject)"}
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {email.fromName || email.fromEmail}
                      {email.receivedAt && (
                        <span className="ml-2 text-muted-foreground/60">
                          · {new Date(email.receivedAt).toLocaleDateString()}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {email.aiProcessed ? (
                      <Badge variant="secondary" className="gap-1 text-xs">
                        <CheckCircle className="w-3 h-3 text-green-500" />
                        {tasks.length} task{tasks.length !== 1 ? "s" : ""}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="gap-1 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        Not analyzed
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground line-clamp-2">{email.snippet}</p>

                {tasks.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Extracted Tasks</p>
                    {tasks.map((task: any, i: number) => (
                      <div key={i} className="flex items-start gap-2 bg-muted/40 rounded-md px-3 py-2">
                        <CheckCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{task.title}</p>
                          {task.description && (
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{task.description}</p>
                          )}
                        </div>
                        <Badge
                          variant={task.priority === "high" ? "destructive" : task.priority === "medium" ? "secondary" : "outline"}
                          className="text-xs shrink-0"
                        >
                          {task.priority}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}

                {!email.aiProcessed && (
                  <div className="flex items-center gap-2 pt-1">
                    <Select
                      value={projId ?? ""}
                      onValueChange={(v) =>
                        setSelectedProject((prev) => ({ ...prev, [email.id]: v }))
                      }
                    >
                      <SelectTrigger className="h-8 text-xs flex-1">
                        <SelectValue placeholder="Link to project (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        {projects.map((p: any) => (
                          <SelectItem key={p.id} value={String(p.id)}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1.5 text-xs shrink-0"
                      disabled={extractMutation.isPending}
                      onClick={() =>
                        extractMutation.mutate({
                          emailId: email.id,
                          projectId: projId ? parseInt(projId) : undefined,
                        })
                      }
                    >
                      <Zap className="w-3 h-3 text-amber-500" />
                      Extract Tasks
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
