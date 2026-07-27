import { redirect } from "next/navigation";
import { HardHat, Ticket } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ContractorProfile, PourLog, PourSession } from "@/lib/types";
import { BuyCreditsPanel } from "@/components/BuyCreditsPanel";
import { NewPourLogLauncher } from "@/components/NewPourLogLauncher";
import { PourLedger } from "@/components/PourLedger";
import { SignOutButton } from "@/components/SignOutButton";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { data: sessions }, { data: logs }] =
    await Promise.all([
      supabase
        .from("contractor_profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle<ContractorProfile>(),
      supabase
        .from("pour_sessions")
        .select("*")
        .order("created_at", { ascending: false })
        .returns<PourSession[]>(),
      supabase
        .from("pour_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .returns<PourLog[]>(),
    ]);

  const credits = profile?.credits ?? 0;

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HardHat className="h-6 w-6 text-safety-dark" aria-hidden />
          <span className="text-lg font-black tracking-tight">BatchSnap</span>
        </div>
        <SignOutButton />
      </header>

      {/* Credit balance + conversion CTA */}
      <section className="rounded-2xl bg-ink p-5 text-white sm:p-6">
        <div className="flex items-center gap-2 text-safety">
          <Ticket className="h-5 w-5" aria-hidden />
          <p className="text-sm font-bold uppercase tracking-wide">
            Available Project Ledger Credits: {credits}
          </p>
        </div>
        <p className="mt-1 text-xs text-white/60">
          One credit dispatches one locked Municipal Pour Log.
        </p>
        <BuyCreditsPanel />
      </section>

      {/* Initiate new pour log */}
      <section className="mt-6">
        <NewPourLogLauncher hasCredits={credits > 0} />
      </section>

      {/* Ledger */}
      <section className="mt-10">
        <h2 className="mb-3 text-sm font-black uppercase tracking-wide text-ink-soft/70">
          Pour Ledger
        </h2>
        <PourLedger sessions={sessions ?? []} logs={logs ?? []} />
      </section>
    </main>
  );
}
