import { useEffect, useRef } from "react";
import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useAuth } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { setAuthTokenGetter } from "@workspace/api-client-react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider } from "@/components/ui/sidebar";

import NotFound from "@/pages/not-found";
import Portfolio from "@/pages/portfolio";
import ProjectDashboard from "@/pages/project-dashboard";
import NewProject from "@/pages/new-project";
import Tasks from "@/pages/tasks";
import Risks from "@/pages/risks";
import Correspondence from "@/pages/correspondence";
import Simulation from "@/pages/simulation";
import Team from "@/pages/team";
import GmailInbox from "@/pages/gmail-inbox";

import { AppLayout } from "@/components/layout/app-layout";

const queryClient = new QueryClient();

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

function ClerkAuthTokenSetter() {
  const { getToken } = useAuth();
  useEffect(() => {
    setAuthTokenGetter(() => getToken());
    return () => setAuthTokenGetter(null);
  }, [getToken]);
  return null;
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Show when="signed-in">
        <SidebarProvider>
          <AppLayout>{children}</AppLayout>
        </SidebarProvider>
      </Show>
      <Show when="signed-out">
        <Redirect to="/sign-in" />
      </Show>
    </>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />
      <Route path="/">
        {() => (
          <ProtectedLayout>
            <Portfolio />
          </ProtectedLayout>
        )}
      </Route>
      <Route path="/projects/new">
        {() => (
          <ProtectedLayout>
            <NewProject />
          </ProtectedLayout>
        )}
      </Route>
      <Route path="/gmail">
        {() => (
          <ProtectedLayout>
            <GmailInbox />
          </ProtectedLayout>
        )}
      </Route>
      <Route path="/projects/:id">
        {() => (
          <ProtectedLayout>
            <ProjectDashboard />
          </ProtectedLayout>
        )}
      </Route>
      <Route path="/projects/:id/tasks">
        {() => (
          <ProtectedLayout>
            <Tasks />
          </ProtectedLayout>
        )}
      </Route>
      <Route path="/projects/:id/risks">
        {() => (
          <ProtectedLayout>
            <Risks />
          </ProtectedLayout>
        )}
      </Route>
      <Route path="/projects/:id/correspondence">
        {() => (
          <ProtectedLayout>
            <Correspondence />
          </ProtectedLayout>
        )}
      </Route>
      <Route path="/projects/:id/simulate">
        {() => (
          <ProtectedLayout>
            <Simulation />
          </ProtectedLayout>
        )}
      </Route>
      <Route path="/projects/:id/team">
        {() => (
          <ProtectedLayout>
            <Team />
          </ProtectedLayout>
        )}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkAuthTokenSetter />
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
