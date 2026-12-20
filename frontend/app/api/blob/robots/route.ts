import { del } from "@vercel/blob";
import { handleUpload } from "@vercel/blob/client";
import { listRobots } from "@/app/robotics/listRobots";
import { maxBytes, robotPath } from "@/app/robotics/models";
import { API_URL } from "@/app/lib/portfolioApi";

function storageUnavailable() {
  const error = process.env.BLOB_READ_WRITE_TOKEN
    ? "Could not reach Blob storage. Check the frontend token and reload."
    : "Set BLOB_READ_WRITE_TOKEN on the Next.js server and restart it to enable robot uploads.";
  return Response.json({ error }, { status: 503 });
}

async function authorized(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization) return false;
  const response = await fetch(`${API_URL}/auth/verify`, {
    headers: { Authorization: authorization }, cache: "no-store",
  });
  return response.ok;
}

export async function GET(request: Request) {
  if (!await authorized(request)) return new Response(null, { status: 403 });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return storageUnavailable();
  try {
    return Response.json(await listRobots());
  } catch {
    return storageUnavailable();
  }
}

export async function DELETE(request: Request) {
  if (!await authorized(request)) return new Response(null, { status: 403 });
  const { pathname } = await request.json();
  if (typeof pathname !== "string" || !robotPath.test(pathname)) return new Response(null, { status: 400 });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return storageUnavailable();
  try {
    await del(pathname);
  } catch {
    return storageUnavailable();
  }
  return new Response(null, { status: 204 });
}

export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return storageUnavailable();
  try {
    const response = await handleUpload({
      request,
      body: await request.json(),
      onBeforeGenerateToken: async pathname => {
        if (!robotPath.test(pathname) || !await authorized(request)) throw new Error("Invalid upload");
        return {
          maximumSizeInBytes: maxBytes,
          allowedContentTypes: ["application/octet-stream"],
          addRandomSuffix: false,
        };
      },
    });
    return Response.json(response);
  } catch {
    return Response.json({ error: "Could not authorize robot upload." }, { status: 400 });
  }
}
