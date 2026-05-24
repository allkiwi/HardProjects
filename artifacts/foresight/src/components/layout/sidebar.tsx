import { useLocation, useRoute } from "wouter";
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader } from "@/components/ui/sidebar";
import { Link } from "wouter";
import { Briefcase, LayoutDashboard, CheckSquare, AlertTriangle, MessageSquare, Activity, Users, PlusCircle } from "lucide-react";

export function AppSidebar() {
  const [location] = useLocation();
  const [match, params] = useRoute("/projects/:id/*?");
  const projectId = match ? params?.id : null;

  return (
    <Sidebar className="border-r border-border bg-sidebar text-sidebar-foreground">
      <SidebarHeader className="h-16 flex items-center px-4 border-b border-sidebar-border">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg text-primary tracking-tight">
          <Activity className="w-5 h-5 text-accent" />
          Foresight
        </Link>
      </SidebarHeader>
      
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Portfolio</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === "/"}>
                  <Link href="/">
                    <Briefcase className="w-4 h-4" />
                    <span>Overview</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === "/projects/new"}>
                  <Link href="/projects/new">
                    <PlusCircle className="w-4 h-4" />
                    <span>New Project</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {projectId && projectId !== "new" && (
          <SidebarGroup>
            <SidebarGroupLabel>Project Mission Control</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === `/projects/${projectId}`}>
                    <Link href={`/projects/${projectId}`}>
                      <LayoutDashboard className="w-4 h-4" />
                      <span>Dashboard</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === `/projects/${projectId}/tasks`}>
                    <Link href={`/projects/${projectId}/tasks`}>
                      <CheckSquare className="w-4 h-4" />
                      <span>Tasks</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === `/projects/${projectId}/risks`}>
                    <Link href={`/projects/${projectId}/risks`}>
                      <AlertTriangle className="w-4 h-4" />
                      <span>Risk Register</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === `/projects/${projectId}/correspondence`}>
                    <Link href={`/projects/${projectId}/correspondence`}>
                      <MessageSquare className="w-4 h-4" />
                      <span>Correspondence</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === `/projects/${projectId}/simulate`}>
                    <Link href={`/projects/${projectId}/simulate`}>
                      <Activity className="w-4 h-4" />
                      <span>Simulation</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === `/projects/${projectId}/team`}>
                    <Link href={`/projects/${projectId}/team`}>
                      <Users className="w-4 h-4" />
                      <span>Team</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
    </Sidebar>
  );
}
