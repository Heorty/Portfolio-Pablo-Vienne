(() => {
  const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mode = () => (calme() ? 'auto' : 'smooth');
  const marquer = (boutons, i) => boutons.forEach((b, k) => b.setAttribute('aria-current', k === i ? 'true' : 'false'));

  // Accueil : repère de position et molette verticale convertie en défilement horizontal.
  const piste = document.querySelector('[data-piste]');
  if (piste) {
    const boutons = [...document.querySelectorAll('[data-aller]')];
    const cartes = [...piste.querySelectorAll('li:not(.cale)')];
    const pas = () => (cartes.length > 1 ? cartes[1].offsetLeft - cartes[0].offsetLeft : 1);
    // La molette avance une cible, et la piste la rejoint en douceur à chaque image.
    let cible = 0, position = 0, image = 0, avant = 0;
    const fin = () => piste.scrollWidth - piste.clientWidth;
    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const avancer = (t) => {
      const ecoule = avant ? Math.min(t - avant, 50) : 16;
      avant = t;
      position += (cible - position) * (1 - Math.exp(-ecoule / 90));
      if (Math.abs(cible - position) < 0.5) position = cible;
      piste.scrollLeft = position;
      image = position === cible ? 0 : requestAnimationFrame(avancer);
    };
    const viser = (x) => {
      if (!image) position = cible = piste.scrollLeft;
      cible = Math.max(0, Math.min(fin(), x(cible)));
      if (calme()) { arreter(); piste.scrollLeft = cible; return; }
      if (!image) { avant = 0; image = requestAnimationFrame(avancer); }
    };
    boutons.forEach((b, k) => b.addEventListener('click', () => {
      viser(() => k * pas());
      marquer(boutons, k);
    }));
    piste.addEventListener('scroll', () => {
      marquer(boutons, Math.max(0, Math.min(cartes.length - 1, Math.round(piste.scrollLeft / pas()))));
    }, { passive: true });
    // Toute la page de l'accueil fait défiler les projets, pas seulement les cartes.
    addEventListener('wheel', (e) => {
      if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      if (document.documentElement.scrollHeight > innerHeight + 1) return; // la page doit d'abord pouvoir défiler
      e.preventDefault();
      const unite = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? piste.clientWidth : 1;
      viser((x) => x + e.deltaY * unite);
    }, { passive: false });
    ['pointerdown', 'touchstart', 'keydown'].forEach((t) => piste.addEventListener(t, arreter, { passive: true }));
  }

  // Fiche projet : sommaire qui suit la lecture.
  const sommaire = [...document.querySelectorAll('[data-section]')];
  if (sommaire.length) {
    const sections = [...document.querySelectorAll('[data-sec]')];
    sommaire.forEach((b, k) => b.addEventListener('click', () => sections[k].scrollIntoView({ behavior: mode(), block: 'start' })));
    addEventListener('scroll', () => {
      let i = 0;
      sections.forEach((s, k) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) i = k; });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) i = sections.length - 1;
      marquer(sommaire, i);
    }, { passive: true });
  }

  // Modèle 3D : 36 vues rangées en grille de 6 × 6, assemblé ou éclaté.
  document.querySelectorAll('[data-modele]').forEach((m) => {
    const vue = m.querySelector('[data-vue]');
    const curseur = m.querySelector('[data-angle]');
    const choix = [...m.querySelectorAll('[data-eclate]')];
    let angle = 0, prise = null;
    const tourner = (a) => {
      angle = ((a % 36) + 36) % 36;
      curseur.value = angle;
      vue.style.backgroundPosition = `${(angle % 6) * 20}% ${Math.floor(angle / 6) * 20}%`;
    };
    curseur.addEventListener('input', () => tourner(Number(curseur.value)));
    choix.forEach((b) => b.addEventListener('click', () => {
      m.classList.toggle('eclate', b.dataset.eclate === '1');
      choix.forEach((c) => c.setAttribute('aria-pressed', c === b ? 'true' : 'false'));
    }));
    vue.addEventListener('pointerdown', (e) => { prise = { x: e.clientX, a: angle }; vue.setPointerCapture(e.pointerId); });
    vue.addEventListener('pointermove', (e) => { if (prise) tourner(prise.a + Math.round((e.clientX - prise.x) / 14)); });
    ['pointerup', 'pointercancel'].forEach((t) => vue.addEventListener(t, () => (prise = null)));
  });
})();
