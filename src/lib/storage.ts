import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const UPLOAD_DIR = path.join(process.cwd(), ".data", "uploads");
const MAX_BYTES = 4 * 1024 * 1024;

/** The file's own first bytes decide its type; the name and MIME type sent by the browser are ignored. */
function detect(b: Buffer): { ext: string; type: string } | null {
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return { ext: "jpg", type: "image/jpeg" };
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return { ext: "png", type: "image/png" };
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP")
    return { ext: "webp", type: "image/webp" };
  return null;
}

export async function saveImage(file: File): Promise<{ url: string } | { error: string }> {
  if (file.size === 0) return { error: "Add a photo of the device." };
  if (file.size > MAX_BYTES) return { error: "The photo must be smaller than 4 MB." };
  const bytes = Buffer.from(await file.arrayBuffer());
  const kind = detect(bytes);
  if (!kind) return { error: "Use a JPG, PNG or WebP photo." };

  const name = `${crypto.randomUUID()}.${kind.ext}`;
  const { SUPABASE_URL: base, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;

  if (base && key) {
    const res = await fetch(`${base}/storage/v1/object/products/${name}`, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, apikey: key, "content-type": kind.type },
      body: new Uint8Array(bytes),
    });
    if (!res.ok) {
      console.error("Supabase upload failed", res.status, await res.text());
      return { error: "The photo could not be uploaded. Try again." };
    }
    return { url: `${base}/storage/v1/object/public/products/${name}` };
  }

  if (process.env.VERCEL) return { error: "Photo uploads are not set up yet." };
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), bytes);
  return { url: `/uploads/${name}` };
}
