// Comptes partagés avec ZenPanel (Firebase). Données de l'appli dans reveil/{uid}.
(async () => {
  const wait = msg => { z.innerHTML = ''; el('p', '', msg); };
  wait('Connexion…');
  let fb, fs, auth, db;
  try {
    const B = 'https://www.gstatic.com/firebasejs/10.14.1/';
    const [app, a, f] = await Promise.all(
      ['app', 'auth', 'firestore'].map(n => import(B + 'firebase-' + n + '.js')));
    const i = app.initializeApp(FIREBASE_CONFIG);
    fb = a; fs = f; auth = a.getAuth(i); db = f.getFirestore(i);
  } catch (e) {
    return wait('Pas de connexion. Recharge la page.');
  }
  let uid = null, prof = null;

  // Même pseudo et même format (pseudo#1234) que ZenPanel.
  async function claim(pseudo) {
    const old = prof?.handleKey;
    for (let k = 0; k < 8; k++) {
      const handle = pseudo + '#' + Math.floor(1000 + Math.random() * 9000);
      const key = handle.toLowerCase();
      try { await fs.setDoc(fs.doc(db, 'handles', key), { uid }); }
      catch (e) { if (e.code === 'permission-denied' && k < 7) continue; throw e; }
      const next = { pseudo, handle, handleKey: key, created: prof?.created || Date.now() };
      await fs.setDoc(fs.doc(db, 'profiles', uid), next);
      prof = next;
      if (old && old !== key) await fs.deleteDoc(fs.doc(db, 'handles', old)).catch(() => {});
      return;
    }
  }

  function askName() {
    z.innerHTML = '';
    el('h2', '', prof ? 'Changer de pseudo' : 'Choisis ton pseudo');
    el('p', '', 'Il sert aussi dans les conversations ZenPanel.');
    const name = el('input', '', '');
    name.maxLength = 20; name.value = prof?.pseudo || '';
    name.placeholder = name.ariaLabel = 'Pseudo';
    el('p', '', '').id = 'msg';
    const ok = btn('Enregistrer', async () => {
      const v = name.value.trim();
      if (!/^[A-Za-z0-9._-]{3,20}$/.test(v)) return fail('3 à 20 caractères : lettres, chiffres, . - _');
      ok.disabled = true;
      try { await claim(v); home(); }
      catch (e) { ok.disabled = false; fail('Enregistrement impossible (' + e.code + ')'); }
    }, z, 'go');
    if (prof) btn('Annuler', account, z, 'go');
  }
  D = { cur: '', users: {} };

  save = () => {
    if (uid) fs.setDoc(fs.doc(db, 'reveil', uid), D.users[uid])
      .catch(() => alert('Sauvegarde impossible.'));
  };

  account = function () {
    z.innerHTML = '';
    if (uid) {
      el('h2', '', 'Mon compte');
      el('h1', '', prof.handle);
      el('p', '', auth.currentUser.email);
      btn('Changer de pseudo', askName, z, 'go');
      btn('Se déconnecter (aussi de ZenPanel)', () => fb.signOut(auth), z, 'go');
      return nav('Compte');
    }
    el('div', 'big', '⏰');
    el('h1', '', 'Wakio');
    el('p', '', 'Connecte-toi avec ton compte ZenPanel, ou crées-en un.');
    const field = (type, label) => {
      const i = el('input', '', '');
      i.type = type; i.placeholder = i.ariaLabel = label;
      return i;
    };
    const email = field('email', 'E-mail');
    const pass = field('password', 'Mot de passe');
    el('p', '', '').id = 'msg';
    const oops = e => fail('Connexion impossible (' + e.code + ')');
    btn('Se connecter', () => fb.signInWithEmailAndPassword(auth, email.value.trim(), pass.value).catch(oops), z, 'go');
    btn('Créer un compte', () => fb.createUserWithEmailAndPassword(auth, email.value.trim(), pass.value).catch(oops), z, 'go');
    btn('Continuer avec Google', () => fb.signInWithPopup(auth, new fb.GoogleAuthProvider()).catch(oops), z, 'go');
  };

  fb.onAuthStateChanged(auth, async user => {
    uid = null; prof = null;
    D = { cur: '', users: {} };
    if (!user) return account();
    wait('Chargement…');
    try {
      const snap = await fs.getDoc(fs.doc(db, 'reveil', user.uid));
      uid = D.cur = user.uid;
      D.users[uid] = snap.exists() ? snap.data()
        : { av: '🦊', n: 0, best: 0, last: '', days: [], done: {}, xp: 0, gel: 0 };
      const p = await fs.getDoc(fs.doc(db, 'profiles', user.uid));
      prof = p.exists() ? p.data() : null;
      prof ? home() : askName();
    } catch (e) {
      wait('Impossible de charger (' + e.code + '). Vérifie les règles Firestore.');
    }
  });
})();
