import { readFile } from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR } from "@/lib/db";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", ico: "image/x-icon" };

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  // Uploads are always saved under a generated name, so anything else is not ours.
  const m = /^[a-f0-9]{24}\.(jpg|png|webp|ico)$/.exec(file);
  if (!m) return new Response(null, { status: 404 });
  try {
    const body = await readFile(path.join(/* turbopackIgnore: true */ UPLOAD_DIR, file));
    return new Response(new Uint8Array(body), {
      headers: { "Content-Type": TYPES[m[1]], "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
