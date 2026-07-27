import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ContractorProfile, PourSession } from "@/lib/types";
import { CaptureInterface } from "@/components/CaptureInterface";

export const dynamic = "force-dynamic";

export default async function CapturePage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const supabase = await createSupabaseServerClient();

  const { data: session } = await supabase
    .from("pour_sessions")
    .select("*")
    .eq("id", sessionId)
    .maybeSingle<PourSession>();

  if (!session) {
    notFound();
  }

  const { data: profile } = await supabase
    .from("contractor_profiles")
    .select("*")
    .maybeSingle<ContractorProfile>();

  return <CaptureInterface session={session} credits={profile?.credits ?? 0} />;
}
