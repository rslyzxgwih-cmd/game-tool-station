export function publisherId(value?:string){
  const id=value?.trim();
  if(!id || !/^(?:ca-)?pub-\d{16}$/.test(id))return null;
  return id.replace(/^ca-/,"");
}

export function adsResponse(value?:string){
  const id=publisherId(value);
  return new Response(id ? `google.com, ${id}, DIRECT, f08c47fec0942fa0\n` : "Not found\n", {
    status:id?200:404,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"public, max-age=300"}
  });
}
