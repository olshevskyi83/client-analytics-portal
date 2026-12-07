import { Pool } from 'pg';
import { hash } from 'bcryptjs';
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const tenants = [ ['Northstar Studio','northstar','#0d9488'], ['Aperture Health','aperture','#6366f1'], ['Summit Commerce','summit','#ea580c'] ];
const channels = ['Google Ads','Meta Ads','LinkedIn Ads'];
const labels = ['Brand Search','Growth Prospecting','Retargeting'];
function random(seed:number){ const x=Math.sin(seed*127.1+78.233)*43758.5453; return x-Math.floor(x); }
const password = await hash('DemoPass123!', 12);
const client = await pool.connect();
try {
 await client.query('BEGIN');
 await client.query('TRUNCATE daily_metrics,campaigns,users,tenants RESTART IDENTITY CASCADE');
 await client.query('INSERT INTO users(email,name,password_hash,role) VALUES($1,$2,$3,$4)', ['admin@demo.local','Portal Admin',password,'admin']);
 for(let t=0;t<tenants.length;t++) {
  const [name,slug,color]=tenants[t];
  const tr=await client.query('INSERT INTO tenants(name,slug,primary_color) VALUES($1,$2,$3) RETURNING id',[name,slug,color]);
  const tenantId=tr.rows[0].id;
  await client.query('INSERT INTO users(tenant_id,email,name,password_hash,role) VALUES($1,$2,$3,$4,$5)',[tenantId,`${slug}@demo.local`,`${name} Client`,password,'client']);
  for(let c=0;c<channels.length;c++) for(let k=0;k<labels.length;k++) {
   const cr=await client.query('INSERT INTO campaigns(tenant_id,name,channel) VALUES($1,$2,$3) RETURNING id',[tenantId,`${labels[k]} · ${channels[c]}`,channels[c]]);
   const campaignId=cr.rows[0].id;
   for(let day=0;day<120;day++) {
    const date=new Date(); date.setUTCHours(12,0,0,0); date.setUTCDate(date.getUTCDate()-119+day);
    const factor=(1+0.12*Math.sin(day/9+c))*(0.8+random(day+c*79+k*11+t*137)*0.4)*(1+t*0.2);
    const spend=Math.round((90+c*65+k*40)*factor*100)/100;
    const impressions=Math.round(spend*(70-c*12+k*4));
    const clicks=Math.round(impressions*(0.022+c*0.003+k*0.002));
    const conversions=Math.round(clicks*(0.035+k*0.009+c*0.004));
    const revenue=Math.round(conversions*(145+t*24+c*16)*100)/100;
    await client.query('INSERT INTO daily_metrics(tenant_id,campaign_id,date,spend,revenue,impressions,clicks,conversions) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',[tenantId,campaignId,date.toISOString().slice(0,10),spend,revenue,impressions,clicks,conversions]);
   }
  }
 }
 await client.query('COMMIT'); console.log('Seeded 3 tenants, 27 campaigns, 3240 daily records, 4 demo users');
} catch(e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); await pool.end(); }
