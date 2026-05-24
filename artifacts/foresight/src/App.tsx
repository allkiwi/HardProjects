import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { SidebarProvider } from "@/components/ui/sidebar";

// Pages
import Portfolio from "@/pages/portfolio";
import ProjectDashboard from "@/pages/project-dashboard";
import NewProject from "@/pages/new-project";
import Tasks from "@/pages/tasks";
import Risks from "@/pages/risks";
import Correspondence from "@/pages/correspondence";
import Simulation from "@/pages/simulation";
import Team from "@/pages/team";

import { AppLayout } from "@/components/layout/app-layout";

const queryClient = new QueryClient();

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Portfolio} />
        <Route path="/projects/new" component={NewProject} />
        <Route path="/projects/:id" component={ProjectDashboard} />
        <Route path="/projects/:id/tasks" component={Tasks} />
        <Route path="/projects/:id/risks" component={Risks} />
        <Route path="/projects/:id/correspondence" component={Correspondence} />
        <Route path="/projects/:id/simulate" component={Simulation} />
        <Route path="/projects/:id/team" component={Team} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SidebarProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </SidebarProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
