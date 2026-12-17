/* Navigation des sections à cartes sur ordinateur (flèches, clavier,
   glisser à la souris, balayage horizontal du pavé tactile, clic sur une
   carte voisine). Le défilement vertical de la page n'est jamais bloqué.
   Sur tablette et téléphone, rien n'est activé : chaque section garde son
   comportement habituel. */

export const ORDINATEUR = '(min-width: 1025px) and (pointer: fine)';

/**
 * @param {HTMLElement} zone  la section (contient les flèches [data-fc])
 * @param {object} o
 * @param {() => number} o.nombre           nombre de positions possibles
 * @param {(i: number) => void} o.afficher   met à jour l'affichage pour la position i
 * @param {(i: number) => number} [o.carte] numéro de carte annoncé pour la position i (0 = première)
 * @param {() => number} [o.total]          nombre de cartes annoncé
 * @param {(el: Element) => number} [o.positionDe] position à atteindre si l'on clique sur cet élément (-1 sinon)
 * @param {(i: number) => void} [o.activer]  appelé au passage en mode ordinateur
 * @param {() => void} [o.desactiver]       appelé au retour en mode tablette / téléphone
 * @param {() => number} [o.depart]         position de départ à l'activation
 * @param {string} [o.ecrans]               écrans où la navigation est active (par défaut : ordinateur)
 */
export function navigationCartes(zone, o) {
  const fc = zone.querySelector('[data-fc]');
  if (!fc) return null;
  const prec = fc.querySelector('[data-fc-prec]');
  const suiv = fc.querySelector('[data-fc-suiv]');
  const annonce = fc.querySelector('[data-fc-annonce]');
  const modele = annonce?.dataset.modele || '{n} / {total}';
  const mq = window.matchMedia(o.ecrans || ORDINATEUR);
  let i = 0;
  let ctrl = null;

  const borne = (k) => Math.max(0, Math.min(o.nombre() - 1, k));
  const boutons = () => {
    prec.disabled = i <= 0;
    suiv.disabled = i >= o.nombre() - 1;
  };
  const aller = (k, annoncer = true) => {
    k = borne(k);
    if (k === i) { boutons(); return; }
    i = k;
    o.afficher(i);
    boutons();
    if (annoncer && annonce) {
      const n = (o.carte ? o.carte(i) : i) + 1;
      const total = o.total ? o.total() : o.nombre();
      annonce.textContent = modele.replace('{n}', String(n)).replace('{total}', String(total));
    }
  };

  const activer = () => {
    ctrl = new AbortController();
    const sig = { signal: ctrl.signal };
    zone.classList.add('fleches-actif');
    // Le défilement doux de la page ignore les gestes horizontaux faits sur la section
    zone.setAttribute('data-lenis-prevent-horizontal', '');
    o.activer?.(i);
    i = borne(o.depart ? o.depart() : i);
    o.afficher(i);
    boutons();

    prec.addEventListener('click', () => aller(i - 1), sig);
    suiv.addEventListener('click', () => aller(i + 1), sig);

    // Clavier : flèches gauche et droite quand le focus est dans la section,
    // ou quand la section est bien visible et que rien d'autre n'a le focus.
    let visible = false;
    const obs = new IntersectionObserver(([e]) => { visible = e.intersectionRatio >= 0.5; }, { threshold: [0, 0.5, 1] });
    obs.observe(zone);
    ctrl.signal.addEventListener('abort', () => obs.disconnect());
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const actif = document.activeElement;
      const dedans = actif && zone.contains(actif);
      const libre = !actif || actif === document.body;
      if (!dedans && !(libre && visible)) return;
      if (actif && /^(INPUT|TEXTAREA|SELECT)$/.test(actif.tagName)) return;
      e.preventDefault();
      aller(i + (e.key === 'ArrowRight' ? 1 : -1));
    }, sig);

    // Pavé tactile : un balayage horizontal fait passer une carte.
    // Les gestes verticaux ne sont jamais interceptés.
    let cumul = 0;
    let dernier = 0;
    let gesteUtilise = false;
    zone.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      const maintenant = performance.now();
      if (maintenant - dernier > 220) { cumul = 0; gesteUtilise = false; }
      dernier = maintenant;
      cumul += e.deltaX;
      if (!gesteUtilise && Math.abs(cumul) > 35) {
        gesteUtilise = true;
        aller(i + Math.sign(cumul));
      }
    }, { ...sig, passive: false });

    // Glisser à la souris : un geste horizontal fait passer une carte,
    // un geste vertical laisse la page défiler normalement.
    let x0 = 0;
    let y0 = 0;
    let appui = false;
    let glisse = false;
    zone.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button, a, input, textarea, select')) return;
      appui = true; glisse = false; x0 = e.clientX; y0 = e.clientY;
    }, sig);
    window.addEventListener('pointermove', (e) => {
      if (!appui) return;
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - y0)) {
        glisse = true;
        zone.classList.add('fleches-glisse');
      }
    }, sig);
    window.addEventListener('pointerup', (e) => {
      if (!appui) return;
      appui = false;
      zone.classList.remove('fleches-glisse');
      const dx = e.clientX - x0;
      if (glisse && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - y0)) aller(i - Math.sign(dx));
    }, sig);
    window.addEventListener('pointercancel', () => { appui = false; zone.classList.remove('fleches-glisse'); }, sig);
    // Pas de glisser-déposer des photos
    zone.addEventListener('dragstart', (e) => e.preventDefault(), sig);

    // Clic sur une carte voisine : elle passe au premier plan
    zone.addEventListener('click', (e) => {
      if (glisse) { glisse = false; e.preventDefault(); return; }
      if (!o.positionDe || e.target.closest('button, a')) return;
      const k = o.positionDe(e.target);
      if (k >= 0 && k !== i) aller(k);
    }, sig);

    // Les tailles changent (fenêtre redimensionnée) : on recalcule
    const ro = new ResizeObserver(() => { i = borne(i); o.afficher(i); boutons(); });
    ro.observe(zone);
    ctrl.signal.addEventListener('abort', () => ro.disconnect());
  };

  const desactiver = () => {
    ctrl?.abort();
    ctrl = null;
    zone.classList.remove('fleches-actif', 'fleches-glisse');
    zone.removeAttribute('data-lenis-prevent-horizontal');
    if (annonce) annonce.textContent = '';
    o.desactiver?.();
  };

  mq.addEventListener('change', (e) => (e.matches ? activer() : desactiver()));
  if (mq.matches) activer();
  else o.desactiver?.();

  return { mq, get index() { return i; }, aller };
}
