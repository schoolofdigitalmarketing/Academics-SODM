import { NextResponse } from "next/server";

import { safeEqual } from "@/lib/auth";
import { retryPendingBackups } from "@/lib/drive";

export const maxDuration = 60;

/** Nightly sweep (see vercel.json) that retries any file not yet in Drive. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const provided = request.headers.get("authorization")?.replace("Bearer ", "") ?? "";

  if (!secret || !safeEqual(provided, secret)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const result = await retryPendingBackups();
  return NextResponse.json({ ok: true, ...result });
}
