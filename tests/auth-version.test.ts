import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSession} from '../lib/auth';
import {jwtVerify} from 'jose';
test('signed sessions contain an explicit revocation version',async()=>{
 const previous=process.env.SESSION_SECRET;
 try{
  process.env.SESSION_SECRET='test-secret-longer-than-thirty-two-randomish-chars';
  const token=await createSession('example',3);
  const result=await jwtVerify(token,new TextEncoder().encode(process.env.SESSION_SECRET));
  assert.equal(result.payload.sub,'example');
  assert.equal(result.payload.v,3);
 }finally{
  if(previous===undefined)delete process.env.SESSION_SECRET;
  else process.env.SESSION_SECRET=previous;
 }
});
