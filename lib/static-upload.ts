import * as yauzl from 'yauzl';
import { mkdir, rm, rename, stat } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { join, posix, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { randomUUID, createHash } from 'node:crypto';
const allowed=new Set(['.html','.htm','.css','.js','.mjs','.json','.png','.jpg','.jpeg','.gif','.webp','.svg','.ico','.woff','.woff2','.ttf','.txt','.xml','.webmanifest','.map','.pdf']);
const MAX_FILES=250,MAX_UNCOMPRESSED=30*1024*1024;
export type ZipManifest={path:string;bytes:number}[];
function validateName(name:string,isDirectory:boolean){
 if(!name || name.length>240 || name.includes('\\') || name.startsWith('/') || name.includes('\0'))throw new Error('Unsafe ZIP path');
 const base=isDirectory?name.slice(0,-1):name;
 const segments=base.split('/');
 if(segments.some(s=>!s||s==='.'||s==='..'||s.startsWith('.')))throw new Error('Unsafe ZIP segment');
 if(!/^[A-Za-z0-9._\-/]+$/.test(base))throw new Error('Unsupported ZIP filename');
 if(!isDirectory){
  const ext=posix.extname(base).toLowerCase();
  if(!allowed.has(ext))throw new Error('Unsupported static asset extension');
 }
 return base;
}
export async function unpackStaticZip(data:Buffer,target:string):Promise<ZipManifest>{
 await mkdir(target,{recursive:true});
 return new Promise((done,reject)=>{
  yauzl.fromBuffer(data,{lazyEntries:true,validateEntrySizes:true},(openError,zip)=>{
   if(openError||!zip){reject(openError??new Error('Invalid ZIP'));return;}
   let count=0,total=0,finished=false;
   const names=new Set<string>();
   const manifest:ZipManifest=[];
   const fail=(e:unknown)=>{if(!finished){finished=true;zip.close();reject(e);}};
   zip.on('error',fail);
   zip.on('end',()=>{
    if(finished)return;
    if(!names.has('index.html'))return fail(new Error('ZIP must contain index.html at root'));
    finished=true;done(manifest);
   });
   zip.on('entry',async(entry)=>{
    try{
     const isDir=entry.fileName.endsWith('/');
     const path=validateName(entry.fileName,isDir);
     const mode=(entry.externalFileAttributes>>>16)&0o170000;
     if(mode===0o120000)throw new Error('ZIP symlinks forbidden');
     count++;
     if(count>MAX_FILES)throw new Error('Too many archive files');
     total+=entry.uncompressedSize;
     if(total>MAX_UNCOMPRESSED)throw new Error('Uncompressed archive too large');
     if(names.has(path))throw new Error('Duplicate ZIP path');
     names.add(path);
     const output=resolve(target,path);
     if(!output.startsWith(resolve(target)+sep))throw new Error('Path traversal');
     if(isDir){await mkdir(output,{recursive:true});zip.readEntry();return;}
     await mkdir(resolve(output,'..'),{recursive:true});
     zip.openReadStream(entry,async(streamErr,stream)=>{
      if(streamErr||!stream)return fail(streamErr??new Error('ZIP stream failed'));
      try{
       await pipeline(stream,createWriteStream(output,{flags:'wx',mode:0o640}));
       const file=await stat(output);
       if(file.size!==entry.uncompressedSize)throw new Error('Archive size mismatch');
       manifest.push({path,bytes:file.size});
       zip.readEntry();
      }catch(e){fail(e);}
     });
    }catch(e){fail(e);}
   });
   zip.readEntry();
  });
 });
}
export const newDeploymentId=()=>randomUUID();
