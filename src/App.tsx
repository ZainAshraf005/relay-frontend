import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { api, getToken, setToken } from "./api";
import { Layout } from "./components/Layout";
import { DashboardPage } from "./pages/DashboardPage";
import { IssueDetailPage } from "./pages/IssueDetailPage";
import { IssuesPage } from "./pages/IssuesPage";
import { LoginPage } from "./pages/LoginPage";
import { SettingsPage } from "./pages/SettingsPage";
import type { User } from "./types";

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [needsWhatsAppSetup, setNeedsWhatsAppSetup] = useState(false);

  async function checkSessionSetup() {
    try {
      const st = await api.waStatus();
      setNeedsWhatsAppSetup(!st.has_session);
    } catch {
      setNeedsWhatsAppSetup(false);
    }
  }

  useEffect(() => {
    const onUnauth = () => setUser(null);
    window.addEventListener("relay:unauthorized", onUnauth);
    if (!getToken()) {
      setChecking(false);
    } else {
      api
        .me()
        .then(async (u) => {
          setUser(u);
          await checkSessionSetup();
        })
        .catch(() => setToken(null))
        .finally(() => setChecking(false));
    }
    return () => window.removeEventListener("relay:unauthorized", onUnauth);
  }, []);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Loading Relay...
      </div>
    );
  }

  if (!user) {
    return (
      <LoginPage
        onLogin={(loggedInUser, isNewSignup) => {
          setUser(loggedInUser);
          if (isNewSignup) {
            setNeedsWhatsAppSetup(true);
          } else {
            void checkSessionSetup();
          }
        }}
      />
    );
  }

  function handleLogout() {
    setToken(null);
    setUser(null);
    setNeedsWhatsAppSetup(false);
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout user={user} onLogout={handleLogout} />}>
          <Route
            path="/"
            element={needsWhatsAppSetup ? <Navigate to="/settings" replace /> : <DashboardPage />}
          />
          <Route path="/issues" element={<IssuesPage />} />
          <Route path="/issues/:id" element={<IssueDetailPage user={user} />} />
          <Route path="/settings" element={<SettingsPage user={user} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
