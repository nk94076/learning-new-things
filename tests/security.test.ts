import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sameOrigin } from '../lib/request-security';
import { makeToken,tokenHash,recordName,recordValue } from '../lib/domain-verification';
test('same origin accepts HTTPS app origin',()=>{
 const req=new Request('https://botlens.cloud/api/auth/login',{method:'POST',headers:{origin:'https://botlens.cloud',host:'botlens.cloud'}});
 assert.equal(sameOrigin(req),true);
});
test('same origin rejects foreign origin',()=>{
 const req=new Request('https://botlens.cloud/api/auth/login',{method:'POST',headers:{origin:'https://attacker.example',host:'botlens.cloud'}});
 assert.equal(sameOrigin(req),false);
});
test('same origin rejects missing origin',()=>{
 const req=new Request('https://botlens.cloud/api/auth/login',{method:'POST',headers:{host:'botlens.cloud'}});
 assert.equal(sameOrigin(req),false);
});
test('verification tokens are different and hashed',()=>{
 const a=makeToken(),b=makeToken();
 assert.notEqual(a,b);
 assert.notEqual(tokenHash(a),a);
 assert.equal(recordName('example.com'),'_trafficcloud-verify.example.com');
 assert.equal(recordValue(a),'trafficcloud-verification='+a);
});
