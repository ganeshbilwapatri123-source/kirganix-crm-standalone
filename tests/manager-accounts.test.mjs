import test from 'node:test';
import assert from 'node:assert/strict';
import {createApplication} from '../server/app.mjs';
import {canCreateAccount} from '../server/permissions.mjs';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const origin='https://crm.example.test';
function fixture(role,{duplicate=false,failInsert=false}={}){
  const actor={id:'actor',user_id:'actor-auth',email:'actor@example.test',name:'Actor',active:1,role};
  const accounts=[actor],created=[],deleted=[],activity=[];
  const DB={prepare(sql){let args=[];return {bind(...values){args=values;return this;},async first(){
    if(sql.includes('FROM accounts WHERE user_id'))return accounts.find(a=>a.user_id===args[0])||null;
    if(sql.includes('FROM accounts WHERE email'))return duplicate?{id:'existing'}:accounts.find(a=>a.email===args[0])||null;
    if(sql.includes('FROM settings'))return null;
    return null;
  },async all(){if(sql.includes('FROM accounts'))return {results:accounts};return {results:[]};},async run(){
    if(sql.startsWith('INSERT INTO accounts')){if(failInsert)throw Error('simulated storage error');accounts.push({id:args[0],email:args[1],name:args[2],role:args[3],active:1});}
    if(sql.startsWith('UPDATE accounts SET user_id')){const a=accounts.find(a=>a.email===args[1]);if(a)a.user_id=args[0];}
    if(sql.startsWith('INSERT INTO activities'))activity.push(args);
    return {meta:{changes:1}};
  }};}};
  const user={id:actor.user_id,email:actor.email,app_metadata:{password_version:'current'}};
  const auth={auth:{async getUser(){return {data:{user}};},async getClaims(){return {data:{claims:{app_metadata:{password_version:'current'}}}};}}};
  const admin={auth:{admin:{async createUser(body){created.push(body);return {data:{user:{id:'new-auth'}}};},async deleteUser(id){deleted.push(id);return {error:null};}}}};
  const app=createApplication({DB,pool:{},admin,authFor:()=>auth,env:{APP_ORIGIN:origin}});
  async function post(path,body){return app(new Request(origin+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)}));}
  return {post,app,created,deleted,accounts,activity};
}
const employee={name:'Employee',email:'employee@example.test',role:'Sales',password:'private-temporary-password'};
test('role policy allows managers to add Sales, never Managers or Founders',()=>{
  assert(canCreateAccount('Manager','Sales'));assert(!canCreateAccount('Manager','Manager'));assert(!canCreateAccount('Manager','Founder'));assert(!canCreateAccount('Sales','Sales'));assert(!canCreateAccount(undefined,'Sales'));assert(canCreateAccount('Founder','Manager'));assert(canCreateAccount('Founder','Sales'));assert(!canCreateAccount('Founder','Founder'));
});
test('manager creates a working linked Sales account with a mandatory password change',async()=>{
  const f=fixture('Manager'),r=await f.post('/api/accounts',employee);assert.equal(r.status,200);assert.equal(f.created.length,1);assert.equal(f.created[0].app_metadata.must_change_password,true);assert.equal(f.accounts[1].role,'Sales');assert.equal(f.accounts[1].user_id,'new-auth');assert.equal(f.activity.length,1);
});
test('manager cannot escalate account role even by sending a forged API request',async()=>{
  for(const role of ['Manager','Founder','Admin']){const f=fixture('Manager'),r=await f.post('/api/accounts',{...employee,role});assert.equal(r.status,403);assert.equal(f.created.length,0);assert.equal(f.accounts.length,1);}
});
test('Sales cannot create accounts and managers cannot reset passwords or disable employees',async()=>{
  const sales=fixture('Sales');assert.equal((await sales.post('/api/accounts',employee)).status,403);assert.equal(sales.created.length,0);
  const manager=fixture('Manager');for(const path of ['/api/account-password','/api/account-status'])assert.equal((await manager.post(path,{id:'other',password:employee.password,active:false})).status,403);
});
test('Founder retains both Manager and Sales account creation',async()=>{
  for(const role of ['Manager','Sales']){const f=fixture('Founder');assert.equal((await f.post('/api/accounts',{...employee,role})).status,200);assert.equal(f.accounts[1].role,role);}
});
test('duplicates and invalid passwords are rejected before provider creation',async()=>{
  const duplicate=fixture('Manager',{duplicate:true});assert.equal((await duplicate.post('/api/accounts',employee)).status,409);assert.equal(duplicate.created.length,0);
  const invalid=fixture('Manager');assert.equal((await invalid.post('/api/accounts',{...employee,password:'short'})).status,400);assert.equal(invalid.created.length,0);
});
test('storage failure removes the newly created provider account',async()=>{
  const f=fixture('Manager',{failInsert:true});assert.equal((await f.post('/api/accounts',employee)).status,500);assert.deepEqual(f.deleted,['new-auth']);
});
test('manager account creation does not reveal company accounts or broaden lead access',async()=>{
  const f=fixture('Manager');await f.post('/api/accounts',employee);const r=await f.app(new Request(origin+'/api/state'));const state=await r.json();assert.equal(state.accounts.length,1);assert.equal(state.accounts[0].id,'actor');assert.equal(state.leads.length,0);
});
test('manager Team screen shows employee creation without Founder account controls',async()=>{
  const code=(await readFile(new URL('../web/app.js',import.meta.url),'utf8')).split('\n').filter(line=>line.startsWith('function teamView(')||line.startsWith('function managerAccountDialog(')).join('\n');
  const form={},context={state:{user:{role:'Manager'}},founder:()=>false,modal(title,html){context.html=html;},label:(name,html)=>name+html,input:(name)=>'<input name="'+name+'">',$:()=>form,submit(){}};
  runInNewContext(code,context);assert.match(context.teamView(),/id="newAccount"/);assert(!context.teamView().includes('data-reset-password'));
  context.managerAccountDialog();assert.match(context.html,/name="role" value="Sales"/);assert(!context.html.includes('<option>Manager</option>'));assert.equal(typeof form.onsubmit,'function');
});
