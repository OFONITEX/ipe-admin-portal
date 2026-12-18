"use client";

import React, { useState, useEffect } from "react";
import "./globals.css";
import { AdminSidebar } from "@/components/AdminSidebar";
import { usePathname, useRouter } from "next/navigation";
import { Shield, Bell, User, Loader2, Database, ShieldCheck } from "lucide-react";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const normalizedPath = (pathname || "").replace(/\/+$/, "") || "/";
  const isLoginPage = normalizedPath === "/login" || normalizedPath === "/admin/login";

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminUser, setAdminUser] = useState<any>(null);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (isLoginPage) {
      setCheckingAuth(false);
      return;
    }

    verifySession();
  }, [pathname, isLoginPage]);

  const verifySession = async () => {
    setCheckingAuth(true);
    try {
      const res = await fetch("/api/admin/auth");
      const data = await res.json();
      if (res.ok && data.authenticated) {
        setIsAuthenticated(true);
        setAdminUser(data.admin);
        fetchQueueCount();
      } else {
        setIsAuthenticated(false);
        router.replace("/login");
      }
    } catch {
      setIsAuthenticated(false);
      router.replace("/login");
    } finally {
      setCheckingAuth(false);
    }
  };

  const fetchQueueCount = async () => {
    try {
      const res = await fetch("/api/submissions");
      const data = await res.json();
      if (res.ok && data.success) {
        const waiting = data.data.filter((s: any) => s.status === "PAID_PENDING_ACCEPTANCE").length;
        setPendingCount(waiting);
      }
    } catch {}
  };

  return (
    <html lang="en">
      <head>
        <title>InstantIPESubmit Admin Portal | Clearance & Operations Console</title>
        <meta
          name="description"
          content="Dedicated administration and clearance console for InstantIPESubmit (admin.instantipesubmit.com.ng)."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="antialiased min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500 selection:text-slate-950">
        {isLoginPage ? (
          <main className="min-h-screen">{children}</main>
        ) : checkingAuth ? (
          <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 text-emerald-400 flex items-center justify-center shadow-xl">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
            <div className="text-center space-y-1">
              <p className="text-sm font-semibold text-slate-200">Verifying Admin Authorization</p>
              <p className="text-xs text-slate-500 font-mono">InstantIPESubmit Security Protocol</p>
            </div>
          </div>
        ) : !isAuthenticated ? null : (
          <div className="flex min-h-screen bg-slate-900 text-slate-100">
            {/* Sidebar (Only visible when authenticated) */}
            <AdminSidebar pendingAcceptanceCount={pendingCount} />

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 bg-slate-950">
              {/* Top Header */}
              <header className="h-16 border-b border-slate-800 bg-slate-900/80 backdrop-blur px-6 flex items-center justify-between sticky top-0 z-40">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    OPERATOR CONSOLE
                  </span>
                  <span className="text-xs text-emerald-400 hidden sm:inline font-mono font-semibold">
                    admin.instantipesubmit.com.ng
                  </span>
                  <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                    <Database className="w-3 h-3 text-emerald-400" />
                    Supabase Synced
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  {pendingCount > 0 && (
                    <div className="flex items-center gap-2 px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full text-xs font-semibold animate-pulse">
                      <Bell className="w-3.5 h-3.5" />
                      <span>{pendingCount} Awaiting Acceptance</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2.5 pl-3 border-l border-slate-800 text-xs">
                    <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold">
                      <User className="w-4 h-4" />
                    </div>
                    <span className="font-medium text-slate-200 hidden sm:inline">
                      {adminUser?.email || "Iniobongunyime34@gmail.com"}
                    </span>
                  </div>
                </div>
              </header>

              {/* Content Body */}
              <main className="flex-1 p-6 sm:p-8 overflow-y-auto">{children}</main>
            </div>
          </div>
        )}
      </body>
    </html>
  );
}
