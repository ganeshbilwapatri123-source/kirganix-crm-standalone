const fragment=new URLSearchParams(location.hash.slice(1));
const tokenHash=fragment.get('token_hash');
// Keep the recovery secret out of subsequent URLs, history and referrers.
history.replaceState(null,'',location.pathname);
const form=document.querySelector('#recoveryForm'),message=document.querySelector('#recoveryMessage'),button=form.querySelector('button');
const recoveryLink=document.querySelector('#recoveryLink');
if(tokenHash)document.querySelector('#linkField').hidden=true;
else recoveryLink.required=true;
form.addEventListener('submit',async event=>{
  event.preventDefault();
  const newPassword=document.querySelector('#newPassword').value;
  if(newPassword!==document.querySelector('#confirmPassword').value){message.textContent='The passwords do not match.';return;}
  button.disabled=true;message.textContent='Saving your password…';
  try{
    const response=await fetch('/api/auth/recover',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tokenHash,recoveryLink:recoveryLink.value.trim(),newPassword})});
    const data=await response.json();
    if(!response.ok)throw Error(data.error||'Password could not be saved.');
    form.reset();message.textContent='Password saved. Returning to sign in…';location.replace('/login');
  }catch(error){message.textContent=error.message;button.disabled=false;}
});
