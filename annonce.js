// Affiche l'annonce et le mode maintenance réglés dans Zen Admin
const B='https://www.gstatic.com/firebasejs/10.14.1/';
const [A,AU,F]=await Promise.all(['app','auth','firestore'].map(n=>import(B+'firebase-'+n+'.js')));
while(!A.getApps().length)await new Promise(r=>setTimeout(r,300));
const app=A.getApp(),db=F.getFirestore(app);
let stop,stopAccess,box,gate;
AU.onAuthStateChanged(AU.getAuth(app),u=>{
  stop?.();stopAccess?.();box?.remove();gate?.remove();
  if(!u)return;
  F.setDoc(F.doc(db,'accounts',u.uid),{email:u.email||'',seen:Date.now()},{merge:true}).catch(e=>console.error(e));
  stopAccess=F.onSnapshot(F.doc(db,'access',u.uid),s=>{
    gate?.remove();
    if((s.data()||{})['wakio']!==false)return;
    gate=document.createElement('dialog');
    gate.textContent='Ton accès à ce service a été retiré. ';
    const out=document.createElement('button');out.textContent='Se déconnecter';
    out.onclick=()=>AU.signOut(AU.getAuth(app));
    gate.append(out);gate.oncancel=e=>e.preventDefault();
    gate.style.cssText='width:100%;height:100%;max-width:100%;max-height:100%;border:0;background:#16201d;color:#fff;font:600 16px system-ui;text-align:center;padding-top:40vh';
    document.body.append(gate);gate.showModal();
  },e=>console.error(e));
  stop=F.onSnapshot(F.doc(db,'config','wakio'),s=>{
    const d=s.data()||{};box?.remove();
    if(!d.annonce&&!d.maintenance)return;
    box=document.createElement('div');
    box.textContent=d.annonce||'Maintenance en cours, reviens un peu plus tard.';
    box.style.cssText='position:fixed;z-index:9999;background:#3f6b57;color:#fff;font:600 15px system-ui;text-align:center;padding:14px;'+(d.maintenance?'inset:0;display:grid;place-items:center':'left:12px;right:12px;bottom:90px;border-radius:16px');
    if(!d.maintenance)box.onclick=()=>box.remove();
    document.body.append(box);
  },e=>console.error(e));
});
