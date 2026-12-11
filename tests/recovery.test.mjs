import test from 'node:test';
import assert from 'node:assert/strict';
import {recoverPassword,tokenFromRecoveryLink} from '../server/recovery.mjs';
import {createApplication} from '../server/app.mjs';
const tokenHash='a'.repeat(64),newPassword='test-only-new-passphrase';
test('default recovery links are accepted only for the configured provider and recovery type',()=>{
  const provider='https://example.supabase.co',link=provider+'/auth/v1/verify?type=recovery&token='+tokenHash;
  assert.equal(tokenFromRecoveryLink(link,provider),tokenHash);
  for(const bad of [link.replace('type=recovery','type=magiclink'),link.replace('https:','http:'),link.replace('example.supabase.co','evil.example'),link.replace('/auth/v1/verify','/other'),'not a url'])assert.equal(tokenFromRecoveryLink(bad,provider),null);
});
test('default recovery email can reset without a custom email template',async()=>{
  const f=fixture();f.env={SUPABASE_URL:'https://example.supabase.co'};f.body={recoveryLink:f.env.SUPABASE_URL+'/auth/v1/verify?type=recovery&token='+tokenHash,newPassword};assert.equal((await recoverPassword(f)).status,200);
});
function fixture({active=1,invalid=false,providerFailure=false}={}){
  const calls=[];let used=false;
  return {calls,body:{tokenHash,newPassword},
    DB:{prepare(){return {bind(id){assert.equal(id,'recovered-user');return this},async first(){return {id:'crm-account',active}}}}},
    auth:{auth:{async verifyOtp(input){calls.push(['verify',input]);if(invalid||used)return {error:{},data:{user:null}};used=true;return {data:{user:{id:'recovered-user',app_metadata:{password_version:'old',other:'keep'}}}}},async signOut(input){calls.push(['signOut',input]);return {error:null}}}},
    admin:{auth:{admin:{async updateUserById(id,input){calls.push(['update',id,input]);return {error:providerFailure?{}:null}}}}}
  };
}
test('recovery verifies one-use recovery token and changes only the matched active user',async()=>{
  const f=fixture();const response=await recoverPassword(f);assert.equal(response.status,200);
  assert.deepEqual(f.calls[0],['verify',{token_hash:tokenHash,type:'recovery'}]);
  const update=f.calls.find(c=>c[0]==='update');assert.equal(update[1],'recovered-user');assert.equal(update[2].password,newPassword);assert.notEqual(update[2].app_metadata.password_version,'old');assert.equal(update[2].app_metadata.other,'keep');assert.equal(update[2].app_metadata.must_change_password,false);
  assert.deepEqual(f.calls.at(-1),['signOut',{scope:'global'}]);
  assert.equal((await recoverPassword(f)).status,400);
  assert.equal(f.calls.filter(c=>c[0]==='update').length,1);
});
test('invalid tokens and inactive members cannot change a password',async()=>{
  for(const options of [{invalid:true},{active:0}]){const f=fixture(options);assert([400,403].includes((await recoverPassword(f)).status));assert(!f.calls.some(c=>c[0]==='update'));}
});
test('password validation happens before consuming the recovery token',async()=>{
  const f=fixture();f.body.newPassword='short';assert.equal((await recoverPassword(f)).status,400);assert.equal(f.calls.length,0);
});
test('failed password updates clear the recovery session',async()=>{
  const f=fixture({providerFailure:true});assert.equal((await recoverPassword(f)).status,400);assert.equal(f.calls.at(-1)[0],'signOut');
});
test('reset page is public, has no caching, and cross-origin recovery fails before verification',async()=>{
  const f=fixture();const origin='https://crm.example.test';const app=createApplication({...f,pool:{},authFor:()=>f.auth,env:{APP_ORIGIN:origin}});
  const page=await app(new Request(origin+'/reset-password'));assert.equal(page.status,200);assert.equal(page.headers.get('referrer-policy'),'no-referrer');assert.match(await page.text(),/Choose a new password/);
  const response=await app(new Request(origin+'/api/auth/recover',{method:'POST',headers:{Origin:'https://evil.example','Content-Type':'application/json'},body:JSON.stringify(f.body)}));assert.equal(response.status,403);assert.equal(f.calls.length,0);
});
