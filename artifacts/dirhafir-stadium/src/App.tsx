import type { ComponentType } from "react";
import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AnimatePresence } from "framer-motion";
import { AuthProvider, useAuth } from "@/context/AuthContext";

import NotFound from "@/pages/not-found";
import Splash from "@/pages/Splash";
import Login from "@/pages/Login";
import Home from "@/pages/Home";
import Book from "@/pages/Book";
import Schedule from "@/pages/Schedule";
import AdminHome from "@/pages/AdminHome";
import AdminStats from "@/pages/AdminStats";
import SubAdmins from "@/pages/SubAdmins";
import Profile from "@/pages/Profile";
import Leaderboard from "@/pages/Leaderboard";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component, adminOnly = false }: { component: ComponentType; adminOnly?: boolean }) {
  const { user } = useAuth();
  if (!user) return <Redirect to="/login" />;
  if (adminOnly && user.role !== "admin") return <Redirect to="/home" />;
  return <Component />;
}

function Router() {
  const { user } = useAuth();

  return (
    <AnimatePresence mode="wait">
      <Switch>
        <Route path="/" component={Splash} />
        <Route path="/login" component={Login} />
        <Route path="/home">
          {(user?.role === "admin" || user?.role === "subadmin")
            ? <AdminHome />
            : user
              ? <Home />
              : <Redirect to="/login" />}
        </Route>
        <Route path="/book">
          {user ? <Book /> : <Redirect to="/login" />}
        </Route>
        <Route path="/schedule">
          {user ? <Schedule /> : <Redirect to="/login" />}
        </Route>
        <Route path="/profile">
          {user ? <Profile /> : <Redirect to="/login" />}
        </Route>
        <Route path="/stats">
          {(user?.role === "admin" || user?.role === "subadmin") ? <AdminStats /> : <Redirect to="/home" />}
        </Route>
        <Route path="/sub-admins">
          {user?.role === "admin" ? <SubAdmins /> : <Redirect to="/home" />}
        </Route>
        <Route path="/leaderboard">
          {user ? <Leaderboard /> : <Redirect to="/login" />}
        </Route>
        <Route component={NotFound} />
      </Switch>
    </AnimatePresence>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
