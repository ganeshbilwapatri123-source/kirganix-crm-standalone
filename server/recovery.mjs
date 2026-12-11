import {randomUUID} from 'node:crypto';
import {validPassword} from './security.mjs';

const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function recoverPassword({body,auth,admin,DB}) {
  if(!validPassword(body?.newPassword))return reply({error:'Use a password with 12–128 characters.'},400);
  if(typeof body.tokenHash!=='string'||!/^[a-zA-Z0-9_-]{32,512}$/.test(body.tokenHash))return reply({error:'Open a fresh password recovery link from your email.'},400);
  // Only a one-use recovery token can authorize this operation. An existing
  // login session, setup token, or arbitrary provider user ID is insufficient.
  const verified=await auth.auth.verifyOtp({token_hash:body.tokenHash,type:'recovery'});
  const user=verified.data?.user;
  if(verified.error||!user)return reply({error:'This recovery link has expired or was already used. Request a new one.'},400);
  try {
    const member=await DB.prepare('SELECT id,active FROM accounts WHERE user_id=?').bind(user.id).first();
    if(!member||!member.active)return reply({error:'Your CRM account is not active. Contact the administrator.'},403);
    const updated=await admin.auth.admin.updateUserById(user.id,{
      password:body.newPassword,
      app_metadata:{...user.app_metadata,must_change_password:false,password_version:randomUUID()}
    });
    if(updated.error)return reply({error:'Password could not be saved. Request a fresh recovery link and try again.'},400);
    return reply({ok:true,redirect:'/login'});
  } finally {
    // Clear the recovery session and revoke refresh tokens. Password-version
    // checks also reject previously issued CRM access tokens.
    await auth.auth.signOut({scope:'global'});
  }
}
