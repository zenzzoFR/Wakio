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
  let uid = null;
  D = { cur: '', users: {} };

  save = () => {
    if (uid) fs.setDoc(fs.doc(db, 'reveil', uid), D.users[uid])
      .catch(() => alert('Sauvegarde impossible.'));
  };

  account = function () {
    z.innerHTML = '';
    if (uid) {
      el('h2', '', 'Mon compte');
      el('p', '', auth.currentUser.email);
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
    uid = null;
    D = { cur: '', users: {} };
    if (!user) return account();
    wait('Chargement…');
    try {
      const snap = await fs.getDoc(fs.doc(db, 'reveil', user.uid));
      uid = D.cur = user.uid;
      D.users[uid] = snap.exists() ? snap.data()
        : { av: '🦊', n: 0, best: 0, last: '', days: [], done: {}, xp: 0, gel: 0 };
      home();
    } catch (e) {
      wait('Impossible de charger (' + e.code + '). Vérifie les règles Firestore.');
    }
  });
})();
