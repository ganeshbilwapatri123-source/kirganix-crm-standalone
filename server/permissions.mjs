export function canCreateAccount(actorRole,newRole) {
  return actorRole==='Founder'&&['Manager','Sales'].includes(newRole)
    ||actorRole==='Manager'&&newRole==='Sales';
}
