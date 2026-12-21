export const validReading=(value:string)=>/^\d{1,5}$/.test(value.trim());

export function baselineReady(fields:string[]){
  return fields.length===4 && validReading(fields[0]) && validReading(fields[2]);
}

export function compareRoutes(fields:string[]) {
  if (fields.length!==4 || !fields.every(validReading)) return null;
  const [basePing,testPing,baseSpikes,testSpikes]=fields.map(Number);
  const ping=testPing-basePing, spikes=testSpikes-baseSpikes;
  const verdict=ping===0 && spikes===0 ? "No change in this sample." :
    ping<=0 && spikes<=0 ? "Better in this sample. Repeat before deciding." :
    ping>=0 && spikes>=0 ? "No improvement in this sample. Keep the original route for now." :
    "Mixed results. Repeat the same fight to check the trade-off.";
  return {ping,spikes,verdict};
}
