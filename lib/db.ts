import { Pool } from 'pg';
const globalForPool = globalThis as unknown as {pool?:Pool};
export const db = globalForPool.pool ?? new Pool({connectionString:process.env.DATABASE_URL,max:10});
if(process.env.NODE_ENV!=='production')globalForPool.pool=db;
