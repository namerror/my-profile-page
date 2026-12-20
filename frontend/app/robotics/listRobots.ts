import { list } from "@vercel/blob";
import { robotPath, type Axis, type Robot } from "./models";

export async function listRobots(): Promise<Robot[]> {
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) return [];
  const robots: Robot[] = [];
  let cursor: string | undefined;
  do {
    const result = await list({ prefix: "robot-models/", cursor });
    for (const { pathname, url } of result.blobs) {
      const match = pathname.match(robotPath);
      if (match) robots.push({ axis: (match[1] ?? "z") as Axis, name: match[2].replaceAll("_", " "), pathname, url });
    }
    cursor = result.cursor;
  } while (cursor);
  return robots.sort((a, b) => a.name.localeCompare(b.name));
}
