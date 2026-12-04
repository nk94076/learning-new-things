import { z } from 'zod';
export const credentials=z.object({email:z.string().trim().toLowerCase().email().max(254),password:z.string().min(8).max(128)});
export const domainInput=z.object({hostname:z.string().trim().toLowerCase().max(253).refine(v=>v.length>3&&v.includes('.')&&/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(v),'Invalid hostname'),label:z.string().trim().max(200).default(''),method:z.enum(['manual','cname','nameserver']).default('manual')});
export const domainPatch=z.object({label:z.string().trim().max(200).optional(),action:z.enum(['archive','unarchive']).optional()}).refine(v=>v.label!==undefined||v.action!==undefined);
