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
    boutons.forEach((b, k) => b.addEventListener('click', () => {
      piste.scrollTo({ left: k * pas(), behavior: mode() });
      marquer(boutons, k);
    }));
    piste.addEventListener('scroll', () => {
      marquer(boutons, Math.max(0, Math.min(cartes.length - 1, Math.round(piste.scrollLeft / pas()))));
    }, { passive: true });
    piste.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const fin = piste.scrollWidth - piste.clientWidth;
      if ((e.deltaY < 0 && piste.scrollLeft <= 0) || (e.deltaY > 0 && piste.scrollLeft >= fin - 1)) return;
      e.preventDefault();
      piste.scrollBy({ left: e.deltaY });
    }, { passive: false });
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
