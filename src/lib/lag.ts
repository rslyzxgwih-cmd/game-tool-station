export type Observation = "" | "yes" | "no" | "unknown";

export function checkLag(ping: Observation, frame: Observation, persists: Observation) {
  if (!ping || !frame) return null;
  if (ping === "unknown" || frame === "unknown") return "observe";
  if (frame === "yes") return ping === "yes" ? "mixed" : "graphics";
  if (ping === "no") return "stable";
  if (!persists) return null;
  return persists === "yes" ? "route" : persists === "no" ? "improved" : "retest";
}
