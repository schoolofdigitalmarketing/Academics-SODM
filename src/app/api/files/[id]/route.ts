import { NextResponse } from "next/server";

import { canAccessAttachment } from "@/lib/attachments";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Authorised download proxy. Blob URLs are unguessable but are still treated
 * as private: a special-care attachment must never be readable by a faculty
 * member without that access, even with the direct link.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const { id } = await params;
  const attachment = await prisma.attachment.findUnique({ where: { id } });
  if (!attachment) return NextResponse.json({ error: "Not found." }, { status: 404 });

  if (!canAccessAttachment(user, attachment.entityType)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const upstream = await fetch(attachment.blobUrl);
  if (!upstream.ok || !upstream.body) {
    return NextResponse.json({ error: "The stored file could not be read." }, { status: 502 });
  }

  return new NextResponse(upstream.body, {
    headers: {
      "Content-Type": attachment.mimeType,
      "Content-Disposition": `attachment; filename="${encodeURIComponent(attachment.fileName)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
