import {z} from 'zod';
export const trafficRule=z.object({
 id:z.string().uuid(),
 field:z.enum(['country','device','os','browser','language','event_kind']),
 operator:z.enum(['is','is_not']),
 values:z.array(z.string().trim().min(1).max(100)).min(1).max(50)
}).strict();
export const trafficFilterConfig=z.object({
 mode:z.enum(['all','matching','errors','conversions']).default('all'),
 logic:z.enum(['AND','OR']).default('AND'),
 rules:z.array(trafficRule).max(20).default([])
}).strict();
export type TrafficFilterConfig=z.infer<typeof trafficFilterConfig>;
