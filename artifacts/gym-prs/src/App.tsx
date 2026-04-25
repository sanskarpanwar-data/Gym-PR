import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Shell } from "@/components/layout/Shell";
import Home from "@/pages/Home";
import MuscleDetail from "@/pages/MuscleDetail";
import Exercises from "@/pages/Exercises";
import LogPr from "@/pages/LogPr";
import History from "@/pages/History";
import Login from "@/pages/Login";

const queryClient = new QueryClient();

function Router() {
  const [location] = useLocation();
  const isAuthRoute = location === "/login";

  if (isAuthRoute) {
    return (
      <Switch>
        <Route path="/login" component={Login} />
      </Switch>
    );
  }

  return (
    <Shell>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/muscle/:muscleId" component={MuscleDetail} />
        <Route path="/exercises" component={Exercises} />
        <Route path="/log" component={LogPr} />
        <Route path="/history" component={History} />
        <Route component={NotFound} />
      </Switch>
    </Shell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
