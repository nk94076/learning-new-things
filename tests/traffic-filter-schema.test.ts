import {test} from 'node:test';
import assert from 'node:assert/strict';
import {trafficFilterConfig} from '../lib/traffic-filter-schema';

test('legitimate analytics event filter validates',()=>{
 const c=trafficFilterConfig.parse({mode:'matching',logic:'AND',rules:[{id:'fd89b11d-bb55-42b1-a077-8a1a6931eaa7',field:'country',operator:'is',values:['IN','US']}]});
 assert.equal(c.rules[0].field,'country');
});
test('unsupported traffic routing keys are rejected',()=>{
 assert.equal(trafficFilterConfig.safeParse({mode:'all',logic:'AND',rules:[],pageA:'https://example.com',pageB:'https://elsewhere.example'}).success,false);
});
test('reviewer-identification conditions are not accepted',()=>{
 assert.equal(trafficFilterConfig.safeParse({mode:'matching',logic:'OR',rules:[{id:'fd89b11d-bb55-42b1-a077-8a1a6931eaa7',field:'bot_score',operator:'is',values:['low']}]}).success,false);
});
