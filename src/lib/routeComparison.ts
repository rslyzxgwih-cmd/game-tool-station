export function compareRoutes(fields:string[]) {
  if (fields.length!==4 || fields.some(v=>!/^\d{1,5}$/.test(v.trim()))) return null;
  const [basePing,testPing,baseSpikes,testSpikes]=fields.map(Number);
  const ping=testPing-basePing, spikes=testSpikes-baseSpikes;
  const verdict=ping===0 && spikes===0 ? "No change in this sample." :
    ping<=0 && spikes<=0 ? "Better in this sample. Repeat before deciding." :
    ping>=0 && spikes>=0 ? "No improvement in this sample. Keep the original route for now." :
    "Mixed results. Repeat the same fight to check the trade-off.";
  return {ping,spikes,verdict};
}
