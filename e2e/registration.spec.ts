import {test,expect} from '@playwright/test';
import * as yazl from 'yazl';
test('visitor creates account, adds domain, and can log in again',async({page})=>{
 const stamp=Date.now().toString(36);
 const email='browser-'+stamp+'@example.test';
 const pwd='Test-account-Secret-1234!';
 const hostname='test-'+stamp+'.example.org';
 await page.goto('/register');
 await page.getByLabel('EMAIL ADDRESS').fill(email);
 await page.getByLabel('PASSWORD',{exact:true}).fill(pwd);
 await page.getByLabel('CONFIRM PASSWORD').fill(pwd);
 await page.getByRole('button',{name:/Create account/}).click();
 await expect(page).toHaveURL(/\/dashboard/,{timeout:30000});
 await expect(page.getByRole('heading',{name:'Manage domains'})).toBeVisible();
 await page.getByRole('button',{name:'Add domain'}).click();
 await page.getByLabel('HOSTNAME').fill(hostname);
 await page.getByLabel('LABEL (OPTIONAL)').fill('Browser test');
 await page.getByRole('dialog').getByRole('button',{name:'Add domain'}).click();
 await expect(page.getByRole('heading',{name:hostname})).toBeVisible();
 const domainResponse=await page.request.get('/api/domains');
 const domains=(await domainResponse.json()).domains as Array<{id:string;hostname:string}>;
 const domain=domains.find(d=>d.hostname===hostname);
 expect(domain).toBeTruthy();
 const filter=await page.request.put('/api/domains/'+domain!.id+'/filter-settings',{
  headers:{origin:'http://127.0.0.1:3000'},
  data:{mode:'matching',logic:'AND',rules:[{id:'fd89b11d-bb55-42b1-a077-8a1a6931eaa7',field:'device',operator:'is',values:['Mobile']}]}
 });
 expect(filter.status()).toBe(200);
 const saved=await page.request.get('/api/domains/'+domain!.id+'/filter-settings');
 expect(saved.status()).toBe(200);
 expect((await saved.json()).config.rules[0].values).toEqual(['Mobile']);
 await page.getByRole('button',{name:'Traffic filter'}).first().click();
 console.log('TRAFFIC FILTER BODY:',(await page.locator('body').innerText()).slice(-4000));
 await expect(page.getByRole('heading',{name:'Rules & Monitoring'})).toBeVisible();
 await expect(page.getByText('Stream Mode & Event Scope')).toBeVisible();
 await expect(page.getByRole('navigation',{name:'Domain navigation'})).toBeVisible();
 await expect(page.getByRole('link',{name:/Visit site/})).toHaveAttribute('href','https://'+hostname);
 const zip=new yazl.ZipFile();
 zip.addBuffer(Buffer.from('<!doctype html><title>Preview test</title><h1>Ready</h1>'),'index.html');
 zip.end();
 const chunks:Buffer[]=[];
 for await(const chunk of zip.outputStream)chunks.push(Buffer.from(chunk));
 const upload=await page.request.post('/api/domains/'+domain!.id+'/upload',{
  headers:{origin:'http://127.0.0.1:3000'},
  multipart:{file:{name:'website.zip',mimeType:'application/zip',buffer:Buffer.concat(chunks)}}
 });
 expect(upload.status()).toBe(201);
 const preview=await upload.json();
 expect(preview.previewPath).toContain('/sites/'+domain!.id+'/');
 await page.getByRole('button',{name:'Log out'}).click();
 await expect(page).toHaveURL(/\/login/);
 await page.getByLabel('EMAIL ADDRESS').fill(email);
 await page.getByLabel('PASSWORD').fill(pwd);
 await page.getByRole('button',{name:/Sign in/}).click();
 await expect(page).toHaveURL(/\/dashboard/);
});
