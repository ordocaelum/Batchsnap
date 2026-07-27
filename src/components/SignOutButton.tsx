"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();

  async function signOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={signOut}
      className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-ink-soft/70 hover:bg-ink/5"
    >
      <LogOut className="h-4 w-4" aria-hidden />
      Sign Out
    </button>
  );
}
