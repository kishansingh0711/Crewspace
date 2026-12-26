import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import path from "path";
const sbUrl = () => (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
const sbBucket = () => process.env.SUPABASE_BUCKET || "crewspace-files";
export const sbOn = () => !!(sbUrl() && process.env.SUPABASE_SERVICE_ROLE_KEY);
const sbHead = () => ({ authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`, apikey: process.env.SUPABASE_SERVICE_ROLE_KEY! });
async function sbEnsureBucket() {
  await fetch(`${sbUrl()}/storage/v1/bucket`, { method: "POST", headers: { ...sbHead(), "content-type": "application/json" }, body: JSON.stringify({ id: sbBucket(), name: sbBucket(), public: false }) }).catch(() => {});
}
export const s3On = () => !!(process.env.S3_BUCKET && process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY);
const client = () => new S3Client({ region: process.env.S3_REGION || "auto", endpoint: process.env.S3_ENDPOINT || undefined, forcePathStyle: !!process.env.S3_ENDPOINT, credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID!, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY! } });
export async function putFile(workspaceId: string, id: string, buf: Buffer, mime: string) {
  if (sbOn() && !s3On()) {
    const key = `${workspaceId}/${id}`;
    const up = () => fetch(`${sbUrl()}/storage/v1/object/${sbBucket()}/${key}`, { method: "POST", headers: { ...sbHead(), "content-type": mime || "application/octet-stream", "x-upsert": "true" }, body: new Uint8Array(buf) });
    let r = await up();
    if (!r.ok) { await sbEnsureBucket(); r = await up(); }
    if (!r.ok) throw new Error("Supabase upload failed");
    return "sb:" + key;
  }
  if (s3On()) {
    const key = `${workspaceId}/${id}`;
    await client().send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key, Body: buf, ContentType: mime }));
    return "s3:" + key;
  }
  const dir = path.join(process.cwd(), "uploads", workspaceId), p = path.join(dir, id);
  await mkdir(dir, { recursive: true });
  await writeFile(p, buf);
  return p;
}
export async function removeFile(ref: string) {
  if (ref.startsWith("sb:")) { if (sbOn()) await fetch(`${sbUrl()}/storage/v1/object/${sbBucket()}/${ref.slice(3)}`, { method: "DELETE", headers: sbHead() }).catch(() => {}); return; }
  if (ref.startsWith("s3:")) { if (s3On()) await client().send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: ref.slice(3) })).catch(() => {}); }
  else if (ref) await unlink(ref).catch(() => {});
}
export async function fetchFile(ref: string, name: string, inline = false): Promise<{ url: string } | { body: Buffer }> {
  if (ref.startsWith("sb:")) {
    if (!sbOn()) throw new Error("Supabase is not configured");
    const r = await fetch(`${sbUrl()}/storage/v1/object/sign/${sbBucket()}/${ref.slice(3)}`, { method: "POST", headers: { ...sbHead(), "content-type": "application/json" }, body: JSON.stringify({ expiresIn: 60 }) });
    const j = (await r.json()) as { signedURL?: string };
    if (!r.ok || !j.signedURL) throw new Error("Could not sign file URL");
    return { url: `${sbUrl()}/storage/v1${j.signedURL}${inline ? "" : `&download=${encodeURIComponent(name)}`}` };
  }
  if (ref.startsWith("s3:")) {
    if (!s3On()) throw new Error("S3 is not configured");
    const url = await getSignedUrl(client(), new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: ref.slice(3), ResponseContentDisposition: `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(name)}` }), { expiresIn: 60 });
    return { url };
  }
  return { body: await readFile(ref) };
}
