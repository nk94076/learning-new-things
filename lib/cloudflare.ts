type CloudflareResponse<T>={success:boolean;result:T;errors?:Array<{message:string}>};
export type Zone={id:string;name:string;status:string;name_servers?:string[]};
export type RecordInfo={id:string;type:string;name:string;content:string;proxied?:boolean;ttl?:number};
export async function cfGet<T>(path:string):Promise<T>{
 const token=process.env.CLOUDFLARE_API_TOKEN;
 if(!token)throw new Error('Cloudflare API token not configured');
 if(!path.startsWith('/')||path.startsWith('//'))throw new Error('Invalid API path');
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),10000);
 try{
  const response=await fetch('https://api.cloudflare.com/client/v4'+path,{
   headers:{Authorization:'Bearer '+token,Accept:'application/json'},
   signal:controller.signal,cache:'no-store'
  });
  if(!response.ok)throw new Error('Cloudflare API HTTP '+response.status);
  const body=await response.json() as CloudflareResponse<T>;
  if(!body.success)throw new Error('Cloudflare API request was rejected');
  return body.result;
 }finally{clearTimeout(timeout);}
}

export async function cfPost<T>(path:string,payload:unknown):Promise<T>{
 const token=process.env.CLOUDFLARE_API_TOKEN;
 if(!token)throw new Error('Cloudflare API token not configured');
 if(!path.startsWith('/')||path.startsWith('//'))throw new Error('Invalid API path');
 const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),10000);
 try{
  const response=await fetch('https://api.cloudflare.com/client/v4'+path,{
   method:'POST',headers:{Authorization:'Bearer '+token,Accept:'application/json','Content-Type':'application/json'},
   body:JSON.stringify(payload),signal:controller.signal,cache:'no-store'
  });
  if(!response.ok)throw new Error('Cloudflare API HTTP '+response.status);
  const body=await response.json() as CloudflareResponse<T>;
  if(!body.success)throw new Error('Cloudflare rejected DNS record creation');
  return body.result;
 }finally{clearTimeout(timeout);}
}
