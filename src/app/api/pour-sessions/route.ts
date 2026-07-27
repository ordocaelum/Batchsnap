import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PourSession } from "@/lib/types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Module A — creates a job record (pour session) and returns its unique
 * mobile-friendly capture URL.
 */
export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  let body: { inspectorEmail?: string; siteLabel?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const inspectorEmail = body.inspectorEmail?.trim().toLowerCase() ?? "";
  const siteLabel = body.siteLabel?.trim() || "Untitled Job Site";

  if (!EMAIL_PATTERN.test(inspectorEmail)) {
    return NextResponse.json(
      { error: "Enter a valid inspector email address." },
      { status: 400 }
    );
  }

  const { data: session, error } = await supabase
    .from("pour_sessions")
    .insert({
      contractor_id: user.id,
      inspector_email: inspectorEmail,
      site_label: siteLabel.slice(0, 120),
    })
    .select("*")
    .single<PourSession>();

  if (error || !session) {
    return NextResponse.json(
      { error: "Could not create the job record." },
      { status: 500 }
    );
  }

  const origin =
    process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;

  return NextResponse.json(
    { id: session.id, url: `${origin}/capture/${session.id}` },
    { status: 201 }
  );
}
