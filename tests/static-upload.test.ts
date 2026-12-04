import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import * as yazl from 'yazl';
import {unpackStaticZip} from '../lib/static-upload';
async function archive(entries:Array<{name:string;value:string}>) {
 const zip=new yazl.ZipFile();
 for(const e of entries)zip.addBuffer(Buffer.from(e.value),e.name);
 zip.end();
 const chunks:Buffer[]=[];
 for await (const chunk of zip.outputStream)chunks.push(Buffer.from(chunk));
 return Buffer.concat(chunks);
}
test('safe static zip extracts index and versioned asset',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'tc-zip-'));
 try{
  const input=await archive([{name:'index.html',value:'<h1>Safe</h1>'},{name:'assets/app.css',value:'body { color: black; }'}]);
  const m=await unpackStaticZip(input,dir);
  assert.equal(m.length,2);
  assert.match((await readFile(join(dir,'index.html'))).toString(),/Safe/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('zip without root index.html is rejected',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'tc-zip-'));
 try{
  const input=await archive([{name:'main.html',value:'hi'}]);
  await assert.rejects(unpackStaticZip(input,dir),/index.html/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('hidden files are rejected',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'tc-zip-'));
 try{
  const input=await archive([{name:'index.html',value:'hi'},{name:'.env',value:'secret'}]);
  await assert.rejects(unpackStaticZip(input,dir),/Unsafe ZIP segment/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
