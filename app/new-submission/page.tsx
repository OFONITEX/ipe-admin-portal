"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminNewSubmissionRedirect() {
  const router = useRouter();

  useEffect(() => {
    // Redirection: The Admin Portal does not contain submission forms;
    // all submissions are received automatically via the organized Data Table synchronized with Supabase.
    router.replace("/submissions");
  }, [router]);

  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center space-y-3">
      <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
      <p className="text-xs text-slate-400 font-mono">Redirecting to Submissions Data Table...</p>
    </div>
  );
}
