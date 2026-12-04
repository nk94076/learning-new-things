import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashApiKey } from '../lib/api-key-auth';
test('API keys hash deterministically and never expose raw token in digest',()=>{
 const key='tc_sk_'+ 'a'.repeat(64);
 const hash=hashApiKey(key);
 assert.equal(hash.length,64);
 assert.notEqual(hash,key);
 assert.equal(hash,hashApiKey(key));
});
