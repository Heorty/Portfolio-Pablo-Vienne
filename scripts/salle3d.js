// Salle D3 en 3D : elle tourne lentement, et les murs côté visiteur s'effacent.
const section = document.querySelector('[data-salle]');
const zone = section.querySelector('.vue3d');
const bouton = zone.querySelector('.charger');

async function lancer() {
  bouton.disabled = true;
  bouton.textContent = 'Chargement…';
  const [T, { GLTFLoader }, { DRACOLoader }, { OrbitControls }] = await Promise.all([
    import('three'),
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/loaders/DRACOLoader.js'),
    import('three/addons/controls/OrbitControls.js'),
  ]);
  const chargeur = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(section.dataset.draco));
  const gltf = await chargeur.loadAsync(section.dataset.salle);

  const rendu = new T.WebGLRenderer({ antialias: true, alpha: true });
  rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
  rendu.localClippingEnabled = true;
  rendu.toneMapping = T.ACESFilmicToneMapping;

  const scene = new T.Scene();
  const lampes = [];
  gltf.scene.traverse((o) => o.isLight && lampes.push(o));
  lampes.forEach((l) => l.removeFromParent());
  scene.add(gltf.scene, new T.HemisphereLight(0xffffff, 0x6a5a48, 1.7));
  const soleil = new T.DirectionalLight(0xfff2e0, 1.3);
  soleil.position.set(8, 20, 6);
  scene.add(soleil);

  // Plafond coupé à 3,7 m ; les murs tournés vers la caméra sont effacés au-dessus de la plinthe.
  const cote = { value: new T.Vector4() };
  const boite = { value: new T.Vector4(0.05, 20.23, -13.1, -0.05) };
  const matieres = new Set();
  gltf.scene.traverse((o) => o.isMesh && [].concat(o.material).forEach((m) => matieres.add(m)));
  matieres.forEach((m) => {
    m.side = T.DoubleSide;
    m.clippingPlanes = [new T.Plane(new T.Vector3(0, -1, 0), 3.7)];
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { cote, boite });
      s.vertexShader = 'varying vec3 vMonde;\n' + s.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nvMonde = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = 'varying vec3 vMonde;\nuniform vec4 cote;\nuniform vec4 boite;\n' + s.fragmentShader.replace('void main() {',
        'void main() {\nif (vMonde.y > 0.35 && ((cote.x > 0.5 && vMonde.x < boite.x) || (cote.y > 0.5 && vMonde.x > boite.y) || (cote.z > 0.5 && vMonde.z < boite.z) || (cote.w > 0.5 && vMonde.z > boite.w))) discard;');
    };
  });

  const centre = new T.Vector3(10.14, 1.4, -6.575);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const elevation = (35 * Math.PI) / 180;
  const azimut = (125 * Math.PI) / 180;
  camera.position.set(Math.sin(azimut) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimut) * Math.cos(elevation))
    .multiplyScalar(60).add(centre);

  const toile = rendu.domElement;
  toile.setAttribute('role', 'img');
  toile.setAttribute('aria-label', 'La salle en 3D, à faire tourner');
  zone.replaceChildren(toile);
  const commandes = new OrbitControls(camera, toile);
  commandes.target.copy(centre);
  commandes.enableZoom = false;
  commandes.enablePan = false;
  commandes.enableDamping = true;
  commandes.minPolarAngle = 0.35;
  commandes.maxPolarAngle = 1.15;
  commandes.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  commandes.autoRotateSpeed = 2; // un tour en 30 secondes
  commandes.addEventListener('start', () => (commandes.autoRotate = false));
  toile.style.touchAction = 'pan-y'; // la page continue de défiler au doigt

  const tailler = () => {
    const l = zone.clientWidth, h = zone.clientHeight, demi = 14.2;
    rendu.setSize(l, h, false);
    Object.assign(camera, { left: -demi, right: demi, top: (demi * h) / l, bottom: (-demi * h) / l });
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(tailler).observe(zone);
  tailler();

  const dessiner = () => {
    commandes.update();
    const x = camera.position.x - centre.x, z = camera.position.z - centre.z, seuil = 0.12 * Math.hypot(x, z);
    cote.value.set(+(x < -seuil), +(x > seuil), +(z < -seuil), +(z > seuil));
    rendu.render(scene, camera);
  };
  // Rien n'est calculé quand la vue est hors de l'écran.
  new IntersectionObserver(([e]) => rendu.setAnimationLoop(e.isIntersecting ? dessiner : null)).observe(zone);
}

const essayer = () => lancer().catch(() => {
  bouton.disabled = false;
  bouton.textContent = 'La 3D n’a pas pu se charger. Réessayer';
});
bouton.addEventListener('click', essayer);
// Sur ordinateur la vue démarre seule ; sur téléphone, à la demande (environ 4 Mo).
if (matchMedia('(hover: hover) and (pointer: fine)').matches) essayer();
