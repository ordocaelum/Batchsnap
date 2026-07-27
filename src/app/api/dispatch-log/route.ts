import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { captureWeatherSnapshot } from "@/lib/weather";
import { compileMunicipalPourLogPdf } from "@/lib/pdf";
import { dispatchPourLogEmail } from "@/lib/email";
import type { PourLog, PourSession } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const TICKET_BUCKET = "ticket-scans";
const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
const MIX_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 ._\/-]{0,39}$/;

/**
 * Modules C + D — Background Telemetry Automation Engine and
 * "Municipal Pour Log" compilation/dispatch router.
 *
 * Sequential pipeline triggered by "Lock and Dispatch Log":
 *   1. Validate the job session, contractor identity and credit balance.
 *   2. Capture the Open-Meteo weather snapshot for the pinned GPS fix.
 *   3. Stream the raw ticket photo into the public `ticket-scans` bucket.
 *   4. Write the immutable pour_logs record.
 *   5. Compile the official PDF and dispatch it to the inspector via Resend.
 *   6. Flip is_dispatched, close the session, burn one ledger credit.
 */
export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  // ── Parse & validate the multipart payload ───────────────────────────────
  const form = await request.formData();
  const sessionId = String(form.get("sessionId") ?? "");
  const mixCode = String(form.get("mixCode") ?? "").trim();
  const waterAdded = Number.parseInt(String(form.get("waterAdded") ?? "0"), 10);
  const lat = Number.parseFloat(String(form.get("lat") ?? ""));
  const lon = Number.parseFloat(String(form.get("lon") ?? ""));
  const ticketPhoto = form.get("ticketPhoto");

  if (!sessionId) {
    return NextResponse.json({ error: "Missing job session." }, { status: 400 });
  }
  if (!MIX_CODE_PATTERN.test(mixCode)) {
    return NextResponse.json(
      { error: "Enter the alphanumeric design mix code from the paper ticket." },
      { status: 400 }
    );
  }
  if (!Number.isInteger(waterAdded) || waterAdded < 0 || waterAdded > 500) {
    return NextResponse.json(
      { error: "Water added must be a whole number of gallons (0–500)." },
      { status: 400 }
    );
  }
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180
  ) {
    return NextResponse.json(
      { error: "A valid GPS fix is required to lock the log." },
      { status: 400 }
    );
  }
  if (!(ticketPhoto instanceof File) || ticketPhoto.size === 0) {
    return NextResponse.json(
      { error: "The raw plant ticket photo is required." },
      { status: 400 }
    );
  }
  if (ticketPhoto.size > MAX_PHOTO_BYTES) {
    return NextResponse.json(
      { error: "Ticket photo exceeds the 15 MB limit." },
      { status: 400 }
    );
  }
  if (!ticketPhoto.type.startsWith("image/")) {
    return NextResponse.json(
      { error: "Ticket scan must be an image file." },
      { status: 400 }
    );
  }

  // ── Load the session under RLS (guarantees ownership) ────────────────────
  const { data: session } = await supabase
    .from("pour_sessions")
    .select("*")
    .eq("id", sessionId)
    .maybeSingle<PourSession>();

  if (!session) {
    return NextResponse.json({ error: "Job session not found." }, { status: 404 });
  }
  if (session.status === "dispatched") {
    return NextResponse.json(
      { error: "This pour log was already dispatched and is locked." },
      { status: 409 }
    );
  }

  const admin = createSupabaseAdminClient();

  // ── Burn one ledger credit up front (atomic; refunded on failure) ────────
  const { data: creditConsumed, error: creditError } = await admin.rpc(
    "consume_credit",
    { p_user: user.id }
  );
  if (creditError || creditConsumed !== true) {
    return NextResponse.json(
      { error: "No project ledger credits available. Buy a job credit first." },
      { status: 402 }
    );
  }

  try {
    // ── Step 2: Open-Meteo weather capture ─────────────────────────────────
    const weatherSnapshot = await captureWeatherSnapshot(lat, lon);

    // ── Step 3: Storage push of the raw ticket scan ────────────────────────
    const photoBuffer = Buffer.from(await ticketPhoto.arrayBuffer());
    const extension = extensionForMimeType(ticketPhoto.type);
    const objectPath = `${user.id}/${session.id}-${Date.now()}.${extension}`;

    const { error: uploadError } = await admin.storage
      .from(TICKET_BUCKET)
      .upload(objectPath, photoBuffer, {
        contentType: ticketPhoto.type,
        upsert: false,
      });
    if (uploadError) {
      throw new Error(`Ticket scan archival failed: ${uploadError.message}`);
    }

    const {
      data: { publicUrl: ticketPhotoUrl },
    } = admin.storage.from(TICKET_BUCKET).getPublicUrl(objectPath);

    // ── Step 4: Write the immutable pour log row ───────────────────────────
    const { data: log, error: insertError } = await supabase
      .from("pour_logs")
      .insert({
        contractor_id: user.id,
        mix_code: mixCode,
        water_added: waterAdded,
        // Postgres point literal — x = longitude, y = latitude.
        gps_coordinates: `(${lon},${lat})`,
        weather_snapshot: weatherSnapshot,
        ticket_photo_url: ticketPhotoUrl,
        inspector_email: session.inspector_email,
      })
      .select("*")
      .single<PourLog>();

    if (insertError || !log) {
      throw new Error(
        `Pour log persistence failed: ${insertError?.message ?? "no row returned"}`
      );
    }

    // ── Step 5: Compile the Municipal Pour Log PDF & dispatch it ───────────
    const pdf = await compileMunicipalPourLogPdf({
      log,
      siteLabel: session.site_label,
      ticketPhoto: photoBuffer,
      ticketPhotoContentType: ticketPhoto.type,
    });

    await dispatchPourLogEmail({ log, siteLabel: session.site_label, pdf });

    // ── Step 6: Mark dispatched & close the session ────────────────────────
    const { error: flagError } = await admin
      .from("pour_logs")
      .update({ is_dispatched: true })
      .eq("id", log.id);
    if (flagError) {
      throw new Error(`Failed to flag dispatch state: ${flagError.message}`);
    }

    await admin
      .from("pour_sessions")
      .update({ status: "dispatched", pour_log_id: log.id })
      .eq("id", session.id);

    return NextResponse.json({
      ok: true,
      logId: log.id,
      dispatchedTo: log.inspector_email,
      weather: weatherSnapshot,
    });
  } catch (error) {
    // Refund the credit — the contractor only pays for delivered logs.
    await admin.rpc("add_credits", { p_user: user.id, p_amount: 1 });

    const message =
      error instanceof Error ? error.message : "Dispatch pipeline failed.";
    console.error(`[dispatch-log] session=${sessionId}: ${message}`);
    return NextResponse.json(
      { error: `Dispatch failed — no credit was consumed. ${message}` },
      { status: 502 }
    );
  }
}

function extensionForMimeType(mimeType: string): string {
  switch (mimeType) {
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/heic":
      return "heic";
    default:
      return "jpg";
  }
}
