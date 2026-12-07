const ADMIN_SECURITY_DOC='security';
const ADMIN_USERS_COLLECTION='admin_users';
const PANEL_LABELS={dashboard:'Comercial',financeiro:'Financeiro',relacionamento:'Relacionamento',admin:'Administração'};
let adminAuth=null;
let adminDb=null;
let adminUser=null;
let secondaryAuthApp=null;
let users=[];

const byId=id=>document.getElementById(id);
function setStatus(message,type=''){const el=byId('admin-status');el.textContent=message;el.className=`admin-status ${type}`;}
function authMessage(error){
  if(error?.code==='auth/invalid-credential')return 'Email ou senha incorretos.';
  if(error?.code==='auth/invalid-email')return 'Informe um email válido.';
  return 'Não foi possível concluir o acesso.';
}
function setAuthError(message){byId('admin-auth-error').textContent=message||'';}
function setAuthOpen(open){byId('admin-auth-overlay').classList.toggle('open',open);document.body.style.overflow=open?'hidden':'';}
function renderUsers(){
  const list=byId('user-list');
  if(!users.length){list.innerHTML='<div class="user-card"><div><strong>Nenhum acesso configurado</strong><small>Use Novo usuário para cadastrar o primeiro perfil.</small></div></div>';return;}
  list.innerHTML=users.map(user=>{
    const panels=Object.entries(PANEL_LABELS).map(([key,label])=>`<span class="access-chip ${user.panels?.[key]?'on':''}">${label}</span>`).join('');
    const email=user.email||user.id;
    return `<article class="user-card"><div><strong>${escapeHtml(user.displayName||email)}</strong><small>${escapeHtml(email)} · ${user.active===false?'inativo':'ativo'}</small></div><div class="user-access">${panels}<button class="admin-link" data-edit-user="${escapeAttr(email)}" type="button">Editar</button></div></article>`;
  }).join('');
  list.querySelectorAll('[data-edit-user]').forEach(button=>button.addEventListener('click',()=>openEditor(button.dataset.editUser)));
}
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}
function escapeAttr(value){return escapeHtml(value).replace(/`/g,'&#96;');}
function openEditor(email=''){
  const user=users.find(item=>item.id===email||item.email===email)||{id:'',email:'',displayName:'',active:true,panels:{dashboard:true,financeiro:false,relacionamento:false,admin:false}};
  byId('user-editor').hidden=false;
  byId('editor-title').textContent=email?'Editar usuário':'Novo usuário';
  byId('user-email').value=user.email||email;byId('user-email').readOnly=!!email;
  byId('user-password').value='';
  byId('user-password').required=!email;
  byId('user-password').placeholder=email?'Nova senha (deixe vazio para manter)':'Senha inicial (mínimo 8 caracteres)';
  byId('delete-user').disabled=!email;
  byId('user-name').value=user.displayName||'';byId('user-active').checked=user.active!==false;
  byId('access-dashboard').checked=!!user.panels?.dashboard;byId('access-financeiro').checked=!!user.panels?.financeiro;byId('access-relacionamento').checked=!!user.panels?.relacionamento;byId('access-admin').checked=!!user.panels?.admin;
  if(email) byId('user-name').focus(); else byId('user-email').focus();
}
function closeEditor(){byId('user-editor').hidden=true;byId('user-form').reset();byId('user-email').readOnly=false;}
async function deleteUser(){
  const email=byId('user-email').value.trim().toLowerCase();
  if(!email||byId('user-email').readOnly===false)return;
  if(!confirm(`Excluir o acesso de ${email}? O usuário não poderá mais acessar os painéis permitidos.`))return;
  try{
    await adminDb.collection(ADMIN_USERS_COLLECTION).doc(email).delete();
    closeEditor();
    await loadUsers();
    setStatus('Acesso do usuário excluído. A conta de autenticação permanece no Firebase e pode ser removida pelo Console ou por uma função administrativa.','ok');
  }catch(error){
    console.error(error);
    setStatus('Não foi possível excluir o acesso deste usuário.','error');
  }
}
async function createAuthUser(email,password){
  if(!secondaryAuthApp){
    secondaryAuthApp=firebase.initializeApp(window.OB_FIREBASE_CONFIG,'admin-user-provisioning');
  }
  const secondaryAuth=firebase.auth(secondaryAuthApp);
  try{
    const credential=await secondaryAuth.createUserWithEmailAndPassword(email,password);
    return credential.user.uid;
  }finally{
    await secondaryAuth.signOut().catch(()=>{});
  }
}
async function loadUsers(){
  const snapshot=await adminDb.collection(ADMIN_USERS_COLLECTION).get();
  users=snapshot.docs.map(doc=>({id:doc.id,email:doc.data().email||doc.id,...doc.data()}));
  users.sort((a,b)=>(a.email||'').localeCompare(b.email||''));
  renderUsers();
}
async function saveUser(event){
  event.preventDefault();
  const email=byId('user-email').value.trim().toLowerCase();
  if(!email){setStatus('Informe o email do usuário.','error');return;}
  const password=byId('user-password').value;
  const isNew=!byId('user-email').readOnly;
  if(isNew&&password.length<8){setStatus('Informe uma senha inicial com pelo menos 8 caracteres.','error');return;}
  const data={email:email,displayName:byId('user-name').value.trim(),active:byId('user-active').checked,panels:{dashboard:byId('access-dashboard').checked,financeiro:byId('access-financeiro').checked,relacionamento:byId('access-relacionamento').checked,admin:byId('access-admin').checked},updatedAt:firebase.firestore.FieldValue.serverTimestamp()};
  try{
    if(isNew)data.uid=await createAuthUser(email,password);
    await adminDb.collection(ADMIN_USERS_COLLECTION).doc(email).set(data,{merge:true});
    closeEditor();await loadUsers();setStatus(isNew?'Usuário criado. Ele já pode entrar com o email e a senha informados.':'Acesso salvo.','ok');
  }catch(error){
    console.error(error);
    const message=error?.code==='auth/email-already-in-use'?'Este email já possui uma conta no Firebase Authentication. Use outro email ou edite o acesso existente.':error?.code==='auth/weak-password'?'A senha precisa ter pelo menos 8 caracteres.':'Não foi possível criar o usuário e salvar este acesso.';
    setStatus(message,'error');
  }
}
/* ============================================================
   ADVOGADOS — lista única em meta/lists.ADVS
   Lida pelo Comercial (contratos.adv, ranking/fotos) e pelo
   Relacionamento (relacionamento_interacoes.advogado).
   ============================================================ */
let advogados=[];
let editingAdv=null;
const listsRef=()=>adminDb.collection('meta').doc('lists');
async function loadAdvogados(){
  const snap=await listsRef().get();
  const lista=snap.exists?snap.data()?.ADVS:null;
  advogados=Array.isArray(lista)?lista.filter(nome=>typeof nome==='string'&&nome.trim()):[];
  renderAdvogados();
}
function renderAdvogados(){
  const list=byId('adv-list');
  if(!adminUser){list.innerHTML='';return;}
  if(!advogados.length){list.innerHTML='<div class="user-card"><div><strong>Nenhum advogado cadastrado</strong><small>Use Novo advogado para cadastrar o primeiro.</small></div></div>';return;}
  list.innerHTML=advogados.map((nome,index)=>{
    if(editingAdv===nome){
      return `<article class="user-card"><form class="adv-edit" data-edit-form="${index}"><input type="text" value="${escapeAttr(nome)}" maxlength="40" aria-label="Novo nome"><button class="admin-button muted" type="button" data-cancel-edit>Cancelar</button><button class="admin-button primary" type="submit">Salvar</button></form><div></div></article>`;
    }
    return `<article class="user-card"><div><strong>${escapeHtml(nome)}</strong><small>Comercial · Relacionamento</small></div><div class="user-access"><button class="admin-link" data-edit-adv="${index}" type="button">Editar</button><button class="admin-link danger" data-remove-adv="${index}" type="button">Remover</button></div></article>`;
  }).join('');
  list.querySelectorAll('[data-edit-adv]').forEach(button=>button.addEventListener('click',()=>{editingAdv=advogados[Number(button.dataset.editAdv)];renderAdvogados();list.querySelector('.adv-edit input')?.focus();}));
  list.querySelectorAll('[data-remove-adv]').forEach(button=>button.addEventListener('click',()=>removeAdvogado(advogados[Number(button.dataset.removeAdv)])));
  list.querySelectorAll('[data-cancel-edit]').forEach(button=>button.addEventListener('click',()=>{editingAdv=null;renderAdvogados();}));
  list.querySelectorAll('[data-edit-form]').forEach(form=>form.addEventListener('submit',event=>{event.preventDefault();renameAdvogado(advogados[Number(form.dataset.editForm)],form.querySelector('input').value);}));
}
function normalizeAdvName(value){return String(value||'').trim().replace(/\s+/g,' ');}
function advExists(nome,except=''){return advogados.some(item=>item!==except&&item.toLowerCase()===nome.toLowerCase());}
async function saveAdvList(next){await listsRef().set({ADVS:next},{merge:true});advogados=next;}
function openAdvForm(){byId('adv-form').hidden=false;byId('adv-name').value='';byId('adv-name').focus();}
function closeAdvForm(){byId('adv-form').hidden=true;byId('adv-name').value='';}
async function addAdvogado(event){
  event.preventDefault();
  const nome=normalizeAdvName(byId('adv-name').value);
  if(!nome){byId('adv-name').focus();return;}
  if(advExists(nome)){setStatus(`"${nome}" já está cadastrado.`,'error');return;}
  try{await saveAdvList([...advogados,nome]);closeAdvForm();renderAdvogados();setStatus(`Advogado "${nome}" adicionado.`,'ok');}
  catch(error){console.error(error);setStatus('Não foi possível salvar a lista de advogados.','error');}
}
async function commitInChunks(refs,data){
  for(let start=0;start<refs.length;start+=450){
    const batch=adminDb.batch();
    refs.slice(start,start+450).forEach(ref=>batch.update(ref,data));
    await batch.commit();
  }
}
async function renameAdvogado(antigo,novoBruto){
  const novo=normalizeAdvName(novoBruto);
  if(!novo||novo===antigo){editingAdv=null;renderAdvogados();return;}
  if(advExists(novo,antigo)){setStatus(`"${novo}" já está cadastrado.`,'error');return;}
  if(!confirm(`Renomear "${antigo}" para "${novo}"? Contratos, contatos do Relacionamento e a foto serão atualizados.`))return;
  try{
    setStatus('Atualizando registros...');
    const [contratos,interacoes]=await Promise.all([
      adminDb.collection('contratos').where('adv','==',antigo).get(),
      adminDb.collection('relacionamento_interacoes').where('advogado','==',antigo).get()
    ]);
    await commitInChunks(contratos.docs.map(doc=>doc.ref),{adv:novo});
    await commitInChunks(interacoes.docs.map(doc=>doc.ref),{advogado:novo});
    const photosRef=adminDb.collection('meta').doc('photos');
    const photosSnap=await photosRef.get();
    const photos=photosSnap.exists?photosSnap.data()||{}:{};
    if(photos[antigo]&&!photos[novo]){
      const FieldPath=firebase.firestore.FieldPath;
      await photosRef.update(new FieldPath(novo),photos[antigo],new FieldPath(antigo),firebase.firestore.FieldValue.delete());
    }
    await saveAdvList(advogados.map(item=>item===antigo?novo:item));
    editingAdv=null;renderAdvogados();
    setStatus(`"${antigo}" renomeado para "${novo}" · ${contratos.size} contrato(s) e ${interacoes.size} contato(s) atualizados.`,'ok');
  }catch(error){
    console.error(error);
    setStatus('Não foi possível concluir a renomeação. Parte dos registros pode ter sido atualizada; tente novamente para completar.','error');
  }
}
async function removeAdvogado(nome){
  try{
    const emUso=await adminDb.collection('contratos').where('adv','==',nome).limit(1).get();
    if(!emUso.empty){setStatus(`"${nome}" está em uso em contratos do Comercial e não pode ser removido. Renomeie, se necessário.`,'error');return;}
    if(!confirm(`Remover "${nome}" da lista de advogados?`))return;
    await saveAdvList(advogados.filter(item=>item!==nome));
    renderAdvogados();setStatus(`Advogado "${nome}" removido.`,'ok');
  }catch(error){
    console.error(error);
    setStatus('Não foi possível remover o advogado.','error');
  }
}

function startAdmin(){
  const app=firebase.apps.length?firebase.app():firebase.initializeApp(window.OB_FIREBASE_CONFIG);
  adminAuth=firebase.auth(app);adminDb=firebase.firestore(app);
  byId('admin-auth-form').addEventListener('submit',async event=>{event.preventDefault();setAuthError('');try{await adminAuth.signInWithEmailAndPassword(byId('admin-auth-email').value.trim(),byId('admin-auth-password').value);}catch(error){setAuthError(authMessage(error));}});
  byId('admin-auth-forgot').addEventListener('click',async()=>{try{await adminAuth.sendPasswordResetEmail(byId('admin-auth-email').value.trim());setAuthError('Enviamos um link de recuperação para seu email.');}catch(error){setAuthError(authMessage(error));}});
  byId('admin-logout').addEventListener('click',async()=>{await adminAuth.signOut();await window.OBFirestoreCache?.clearAndReload(adminDb);});
  byId('new-user').addEventListener('click',()=>openEditor());byId('delete-user').addEventListener('click',deleteUser);byId('cancel-user').addEventListener('click',closeEditor);byId('user-form').addEventListener('submit',saveUser);
  byId('new-adv').addEventListener('click',openAdvForm);byId('cancel-adv').addEventListener('click',closeAdvForm);byId('adv-form').addEventListener('submit',addAdvogado);
  adminAuth.onAuthStateChanged(async user=>{
    adminUser=user||null;byId('admin-user').textContent=user?.email||'';byId('admin-logout').hidden=!user;
    if(!user){
      users=[];advogados=[];editingAdv=null;
      renderUsers();renderAdvogados();
      closeEditor();
      setAuthOpen(true);
      window.OBAuthHint?.update(null);
      return;
    }
    // Logado: fecha o login já; a checagem de proprietário abaixo mostra o resultado na página.
    setAuthOpen(false);
    window.OBAuthHint?.update(user);
    const currentUserEmail=(user.email||'').toLowerCase().trim();
    const denyOwner=()=>{
      users=[];
      renderUsers();
      closeEditor();
      setAuthOpen(false);
      setStatus(`A conta logada (${currentUserEmail}) não possui permissão de proprietário. Verifique se o e-mail está em meta/security -> adminEmails.`,'error');
      byId('new-user').disabled=true;
      byId('new-adv').disabled=true;advogados=[];renderAdvogados();
    };
    try{
      // meta/security só é legível por proprietários; para os demais a leitura é negada.
      let security;
      try{security=await adminDb.collection('meta').doc(ADMIN_SECURITY_DOC).get();}
      catch(error){if(error?.code==='permission-denied'){denyOwner();return;}throw error;}
      const securityData=security.data()||{};
      const adminUids=Array.isArray(securityData.adminUids)?securityData.adminUids:[];
      let adminEmails=[];
      if(Array.isArray(securityData.adminEmails)){
        adminEmails=securityData.adminEmails.map(e=>String(e).toLowerCase().trim());
      }else if(typeof securityData.adminEmails==='string'){
        adminEmails=[securityData.adminEmails.toLowerCase().trim()];
      }
      const isOwner=adminUids.includes(user.uid)||(currentUserEmail&&adminEmails.includes(currentUserEmail));
      if(!isOwner){denyOwner();return;}
      byId('new-user').disabled=false;
      byId('new-adv').disabled=false;
      setAuthOpen(false);
      loadAdvogados().catch(err=>{console.error('Erro ao carregar advogados:',err);setStatus('Não foi possível carregar a lista de advogados.','error');});
      try{
        await loadUsers();
        setStatus('Acesso de proprietário confirmado.');
      }catch(err){
        console.error('Erro ao carregar usuários:',err);
        setStatus('Acesso confirmado, mas ocorreu um erro ao listar usuários: '+(err.message||err),'error');
      }
    }catch(error){
      console.error('Erro ao verificar permissão:',error);
      setAuthOpen(false);
      setStatus('Não foi possível verificar as permissões no Firestore: '+(error.message||error),'error');
    }
  });
}
if(typeof firebase==='undefined'||!window.OB_FIREBASE_CONFIG){setAuthOpen(true);setAuthError('Firebase não está configurado.');}else{startAdmin();}
