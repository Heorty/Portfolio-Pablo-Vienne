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
      piste.classList.toggle('defile', piste.scrollLeft > 8);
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

  const sombre = matchMedia('(prefers-color-scheme: dark)');
  const theme = () => (sombre.matches ? 'nuit' : 'jour');
  const charger = (src) => new Promise((ok) => { const i = new Image(); i.onload = i.onerror = ok; i.src = src; });
  const quandVisible = (el, fait, seuil = 0.6) => {
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); fait(); } }, { threshold: seuil });
    o.observe(el);
  };

  // Modèle 3D : 36 vues rangées en grille de 6 × 6, assemblé ou éclaté, ailes moulées ou imprimées.
  document.querySelectorAll('[data-modele]').forEach((m) => {
    const vue = m.querySelector('[data-vue]');
    const curseur = m.querySelector('[data-angle]');
    const eclates = [...m.querySelectorAll('[data-eclate]')];
    const ailes = [...m.querySelectorAll('[data-aile]')];
    let angle = 0, prise = null, eclate = false, aile = '', demande = 0;
    const tourner = (a) => {
      angle = ((a % 36) + 36) % 36;
      curseur.value = angle;
      vue.style.backgroundPosition = `${(angle % 6) * 20}% ${Math.floor(angle / 6) * 20}%`;
    };
    const afficher = () => {
      const src = `${m.dataset.modele}${aile}${eclate ? 'eclate' : 'assemble'}-${theme()}.jpg`;
      const n = ++demande;
      charger(src).then(() => { if (n === demande) vue.style.backgroundImage = `url(${src})`; });
    };
    const choisir = (groupe, b) => groupe.forEach((c) => c.setAttribute('aria-pressed', c === b ? 'true' : 'false'));
    curseur.addEventListener('input', () => tourner(Number(curseur.value)));
    eclates.forEach((b) => b.addEventListener('click', () => { eclate = b.dataset.eclate === '1'; choisir(eclates, b); afficher(); }));
    ailes.forEach((b) => b.addEventListener('click', () => { aile = b.dataset.aile; choisir(ailes, b); afficher(); }));
    sombre.addEventListener('change', afficher);
    vue.addEventListener('pointerdown', (e) => { prise = { x: e.clientX, a: angle }; vue.setPointerCapture(e.pointerId); });
    vue.addEventListener('pointermove', (e) => { if (prise) tourner(prise.a + Math.round((e.clientX - prise.x) / 14)); });
    ['pointerup', 'pointercancel'].forEach((t) => vue.addEventListener(t, () => (prise = null)));
    afficher();
  });

  // Construction pas à pas : une planche de 20 images (4 × 5) par étape.
  document.querySelectorAll('[data-construction]').forEach((c) => {
    const base = c.dataset.construction;
    const choix = [...c.querySelectorAll('[data-variante]')];
    const series = [...c.querySelectorAll('[data-serie]')];
    let arreter = () => {};
    const lecteurs = series.map((serie) => {
      const scene = serie.querySelector('[data-scene]');
      const lire = serie.querySelector('[data-lire]');
      const etapes = [...serie.querySelectorAll('[data-etape]')];
      let k = 0, image = 0, minuteur = 0, enLecture = false, demande = 0;
      const source = (i) => `${base}${etapes[i].dataset.etape}-${theme()}.jpg`;
      const dessiner = (i) => { image = i; scene.style.backgroundPosition = `${(i % 4) * 100 / 3}% ${Math.floor(i / 4) * 25}%`; };
      const stop = () => { clearTimeout(minuteur); enLecture = false; lire.textContent = 'Lire'; demande++; };
      // anime : l'étape se joue ; suite : on enchaîne sur les suivantes.
      const aller = (i, anime, suite) => {
        stop();
        k = (i + etapes.length) % etapes.length;
        etapes.forEach((e, n) => e.setAttribute('aria-current', n === k ? 'step' : 'false'));
        const n = demande, src = source(k);
        if (suite) { enLecture = true; lire.textContent = 'Pause'; }
        charger(src).then(() => {
          if (n !== demande) return;
          scene.style.backgroundImage = `url(${src})`;
          if (k + 1 < etapes.length) charger(source(k + 1));
          if (!anime || calme()) { dessiner(19); if (suite) stop(); return; }
          if (suite) { enLecture = true; lire.textContent = 'Pause'; }
          dessiner(0);
          const avancer = () => {
            if (image < 19) { dessiner(image + 1); minuteur = setTimeout(avancer, 180); }
            else if (suite && k + 1 < etapes.length) minuteur = setTimeout(() => aller(k + 1, true, true), 2500);
            else stop();
          };
          minuteur = setTimeout(avancer, 250);
        });
      };
      lire.addEventListener('click', () => (enLecture ? stop() : aller(k === etapes.length - 1 && image === 19 ? 0 : k, true, true)));
      serie.querySelector('[data-prec]').addEventListener('click', () => aller(k - 1, true, false));
      serie.querySelector('[data-suiv]').addEventListener('click', () => aller(k + 1, true, false));
      etapes.forEach((e, n) => e.addEventListener('click', () => aller(n, true, false)));
      return { aller, stop, courante: () => k };
    });
    let actif = 0;
    choix.forEach((b, i) => b.addEventListener('click', () => {
      lecteurs[actif].stop();
      actif = i;
      choix.forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      series.forEach((s, n) => (s.hidden = n !== i));
      lecteurs[i].aller(0, true, true);
    }));
    sombre.addEventListener('change', () => lecteurs[actif].aller(lecteurs[actif].courante(), false, false));
    // Lecture automatique à la première apparition, sauf si le visiteur a déjà pris la main.
    let touche = false;
    c.addEventListener('click', () => (touche = true));
    quandVisible(c.querySelector('[data-scene]'), () => { if (!touche) lecteurs[actif].aller(0, true, true); });
  });

  // Accueil (72 vues en 8 × 9) : la carte d'un projet en 3D fait un tour au survol (une fois à l'arrivée sur écran tactile).
  document.querySelectorAll('[data-tour]').forEach((t) => {
    if (calme()) return;
    const carte = t.closest('.carte');
    let image = 0, horloge = 0, voulu = false;
    const poser = () => { t.style.backgroundPosition = `${(image % 8) * 100 / 7}% ${Math.floor(image / 8) * 12.5}%`; };
    const arreter = () => { voulu = false; clearInterval(horloge); t.classList.remove('actif'); };
    const lancer = (unSeul) => {
      voulu = true;
      const src = `${t.dataset.tour}${theme()}.jpg`;
      charger(src).then(() => {
        if (!voulu) return;
        t.style.backgroundImage = `url(${src})`;
        image = 0; poser(); t.classList.add('actif');
        clearInterval(horloge);
        let n = 0;
        horloge = setInterval(() => {
          if (unSeul && ++n > 72) { arreter(); return; }
          image = (image + 1) % 72; poser();
        }, 140); // un tour en 10 secondes
      });
    };
    if (matchMedia('(hover: hover)').matches) {
      carte.addEventListener('pointerenter', () => lancer(false));
      carte.addEventListener('pointerleave', arreter);
      carte.addEventListener('focus', () => lancer(false));
      carte.addEventListener('blur', arreter);
    } else {
      quandVisible(t.parentElement, () => setTimeout(() => lancer(true), 1500), 0.9);
    }
  });

  // Fiche : toucher une figure l'ouvre en grand.
  const figures = [...document.querySelectorAll('.fiche figure img')];
  if (figures.length) {
    const boite = document.createElement('dialog');
    boite.className = 'grand-format';
    boite.innerHTML = '<button type="button" autofocus>Fermer</button><img alt="">';
    document.body.append(boite);
    const grande = boite.querySelector('img');
    boite.addEventListener('click', () => boite.close());
    figures.forEach((f) => {
      const ouvrir = () => { grande.src = f.currentSrc || f.src; grande.alt = f.alt; boite.showModal(); };
      f.tabIndex = 0;
      f.setAttribute('role', 'button');
      f.setAttribute('aria-label', `Agrandir : ${f.alt}`);
      f.addEventListener('click', ouvrir);
      f.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ouvrir(); } });
    });
  }
})();
