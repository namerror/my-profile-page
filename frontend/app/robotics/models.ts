export type Axis = "x" | "y" | "z" | "-x" | "-y" | "-z";
export type Robot = { axis: Axis; name: string; pathname: string; url: string };
export const maxBytes = 25 * 1024 * 1024;
export const robotExtensions = ["stl", "obj", "usd", "usdz"] as const;
const robotExtensionPattern = `\\.(${robotExtensions.join("|")})$`;
export const robotFilename = new RegExp(robotExtensionPattern, "i");
export const robotPath = new RegExp(`^robot-models/[a-f0-9-]{36}/(?:(-?[xyz])/)?([a-zA-Z0-9_.-]{1,80})${robotExtensionPattern}`);
