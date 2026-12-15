function editRoleDialog(id){
  if(!founder())return;
  const a=state.accounts.find(x=>x.id===id);if(!a||a.role==='Founder')return;
  modal('Edit employee role',`<form id="roleForm"><p>Existing leads stay assigned to this employee.</p>${label('Role',`<select name="role">${['Manager','Sales'].map(role=>`<option ${role===a.role?'selected':''}>${role}</option>`).join('')}</select>`)}<button class="primary">Save role</button></form>`);
  $('#roleForm').onsubmit=e=>{e.preventDefault();submit(e.target,'/api/account-role',{id,expectedRole:a.role})};
}
function assignLeadDialog(id){
  if(!founder())return;const l=state.leads.find(x=>x.id===id);if(!l)return;
  $('#dialog').close();modal('Assign lead',`<form id="assignForm">${label('Assign to',`<select name="ownerId" required>${ownerOptions(l.ownerId)}</select>`)}<p>Reassignment moves lead access to the selected employee. Call history is preserved.</p><button class="primary">Save assignment</button></form>`);
  $('#assignForm').onsubmit=e=>{e.preventDefault();submit(e.target,'/api/lead-assign',{id,version:l.version})};
}
function editLeadDialog(id){
  if(!founder())return;const l=state.leads.find(x=>x.id===id);if(!l)return;
  $('#dialog').close();modal('Edit lead',`<form id="editLeadForm">${label('Contact name',input('name',l.name,'text',true))}${label('Company',input('company',l.company,'text',true))}${label('Phone',input('phone',l.phone,'tel'))}${label('Email',input('email',l.email,'email'))}${label('Service',input('service',l.service,'text',true))}${label('Requirements',`<textarea name="requirements" maxlength="4000">${E(l.requirements)}</textarea>`)}${label('Assigned to',`<select name="ownerId" required>${ownerOptions(l.ownerId)}</select>`)}<button class="primary">Save lead changes</button></form>`);
  $('#editLeadForm').onsubmit=e=>{e.preventDefault();submit(e.target,'/api/lead-edit',{id,version:l.version})};
}
