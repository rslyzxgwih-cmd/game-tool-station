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

// 先计算每次配对差值，再分别取中位数，避免把不同场次的读数混用。
export function routeMedians(samples:string[][]) {
  if(samples.length<2) return null;
  const ping:number[]=[], spikes:number[]=[];
  for(const fields of samples) {
    const result=compareRoutes(fields);
    if(!result) return null;
    ping.push(result.ping);
    spikes.push(result.spikes);
  }
  function median(values:number[]) {
    values.sort((a,b)=>a-b);
    const mid=Math.floor(values.length/2);
    return values.length%2 ? values[mid] : (values[mid-1]+values[mid])/2;
  }
  return {ping:median(ping),spikes:median(spikes)};
}
