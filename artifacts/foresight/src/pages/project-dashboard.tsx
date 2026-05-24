import { useParams } from "wouter";
import { useGetProjectDashboard, getGetProjectDashboardQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Activity, FileText, CheckCircle2, Clock, AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProjectDashboard() {
  const params = useParams();
  const projectId = Number(params.id);

  const { data: dashboard, isLoading } = useGetProjectDashboard(projectId, {
    query: {
      enabled: !!projectId,
      queryKey: getGetProjectDashboardQueryKey(projectId)
    }
  });

  if (isLoading || !dashboard) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-1/3 bg-muted/50" />
        <div className="grid gap-4 md:grid-cols-4">
          <Skeleton className="h-32 bg-muted/50" />
          <Skeleton className="h-32 bg-muted/50" />
          <Skeleton className="h-32 bg-muted/50" />
          <Skeleton className="h-32 bg-muted/50" />
        </div>
      </div>
    );
  }

  const { taskStats, riskStats, healthScore } = dashboard;

  const healthColor = healthScore > 70 ? "text-green-500" : healthScore >= 40 ? "text-amber-500" : "text-red-500";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Mission Control</h1>
          <p className="text-muted-foreground">Project intelligence and health summary.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm text-muted-foreground uppercase tracking-wider font-mono">Health Index</p>
            <p className={`text-4xl font-mono font-bold ${healthColor}`}>{healthScore}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Tasks</CardTitle>
            <CheckCircle2 className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-mono font-bold">{taskStats.total}</div>
            <p className="text-xs text-muted-foreground mt-1">{taskStats.done} completed</p>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Blocked Tasks</CardTitle>
            <AlertCircle className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-mono font-bold text-red-500">{taskStats.blocked}</div>
            <p className="text-xs text-muted-foreground mt-1">Requires attention</p>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Risks</CardTitle>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-mono font-bold text-amber-500">{riskStats.open}</div>
            <p className="text-xs text-muted-foreground mt-1">{riskStats.critical} critical</p>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Recent Comms</CardTitle>
            <FileText className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-mono font-bold">{dashboard.recentCorrespondence?.length || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Latest updates</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="bg-card">
          <CardHeader>
            <CardTitle>Recent Risks</CardTitle>
            <CardDescription>Latest threats detected mechanically and organically.</CardDescription>
          </CardHeader>
          <CardContent>
            {dashboard.recentRisks?.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent risks identified.</p>
            ) : (
              <div className="space-y-4">
                {dashboard.recentRisks?.map(risk => (
                  <div key={risk.id} className="flex justify-between items-start border-b border-border pb-4 last:border-0 last:pb-0">
                    <div>
                      <p className="font-medium text-sm">{risk.title}</p>
                      <p className="text-xs text-muted-foreground mt-1 font-mono">Status: {risk.status}</p>
                    </div>
                    <Badge variant={risk.severity === 'critical' ? 'destructive' : 'default'} className="font-mono text-[10px]">
                      {risk.severity}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader>
            <CardTitle>Signal Stream</CardTitle>
            <CardDescription>Recent project correspondence and updates.</CardDescription>
          </CardHeader>
          <CardContent>
            {dashboard.recentCorrespondence?.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent communications.</p>
            ) : (
              <div className="space-y-4">
                {dashboard.recentCorrespondence?.slice(0, 5).map(msg => (
                  <div key={msg.id} className="border-b border-border pb-4 last:border-0 last:pb-0">
                    <div className="flex justify-between items-baseline mb-1">
                      <p className="text-xs font-semibold text-accent">{msg.authorName}</p>
                      <Badge variant="outline" className="text-[10px] font-mono">{msg.type}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{msg.content}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
