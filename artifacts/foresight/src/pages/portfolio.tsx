import { useListProjects } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, Activity, CheckCircle, Clock } from "lucide-react";
import { Link } from "wouter";

export default function Portfolio() {
  const { data: projects, isLoading } = useListProjects();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Portfolio Overview</h1>
          <p className="text-muted-foreground">Monitoring active initiatives</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-48 rounded-xl bg-muted/50" />
          <Skeleton className="h-48 rounded-xl bg-muted/50" />
          <Skeleton className="h-48 rounded-xl bg-muted/50" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Portfolio Overview</h1>
        <p className="text-muted-foreground">High-level mission control for all initiatives.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects?.map((project) => (
          <Link key={project.id} href={`/projects/${project.id}`}>
            <Card className="hover:border-accent/50 transition-colors cursor-pointer group bg-card">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg font-semibold group-hover:text-accent transition-colors">
                    {project.name}
                  </CardTitle>
                  <StatusBadge status={project.status} />
                </div>
                <CardDescription className="line-clamp-2 mt-1">
                  {project.description || "No description"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Health</span>
                      <span className="font-mono font-medium">{project.healthScore ?? 0}/100</span>
                    </div>
                    <Progress value={project.healthScore || 0} className="h-1.5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string, color: string, icon: any }> = {
    planning: { label: "Planning", color: "bg-blue-500/10 text-blue-500 border-blue-500/20", icon: Clock },
    active: { label: "Active", color: "bg-green-500/10 text-green-500 border-green-500/20", icon: Activity },
    at_risk: { label: "At Risk", color: "bg-amber-500/10 text-amber-500 border-amber-500/20", icon: AlertCircle },
    delayed: { label: "Delayed", color: "bg-red-500/10 text-red-500 border-red-500/20", icon: AlertCircle },
    completed: { label: "Completed", color: "bg-muted text-muted-foreground border-border", icon: CheckCircle },
  };

  const config = map[status] || map.planning;
  const Icon = config.icon;

  return (
    <Badge variant="outline" className={`font-mono text-xs gap-1 py-0.5 ${config.color}`}>
      <Icon className="w-3 h-3" />
      {config.label}
    </Badge>
  );
}
