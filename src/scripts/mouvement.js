import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

window.__mvt = true;
const html = document.documentElement;
const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pointeurFin = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const EASE = 'expo.out';

/* ------------------------------------------------------------------
   Défilement doux
   ------------------------------------------------------------------ */
let lenis = null;
gsap.registerPlugin(ScrollTrigger);
if (!reduit) {
  lenis = new Lenis({
    duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), anchors: { offset: -80 }, autoRaf: false,
    // Une section peut prendre la main sur la molette (ex. les marraines : une carte par cran)
    virtualScroll: (d) => (typeof window.__molette === 'function' ? window.__molette(d) : true),
  });
  window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ------------------------------------------------------------------
   En-tête : se fait discret à la descente, revient à la remontée
   ------------------------------------------------------------------ */
const entete = document.querySelector('[data-entete]');
let dernierY = window.scrollY;
function surDefilement() {
  const y = window.scrollY;
  if (!entete || html.classList.contains('menu-ouvert')) return;
  entete.classList.toggle('defile', y > 40);
  const descend = y > dernierY + 4;
  const monte = y < dernierY - 4;
  if (descend && y > 160 && !entete.contains(document.activeElement)) entete.classList.add('cache');
  else if (monte || y < 160) entete.classList.remove('cache');
  if (Math.abs(y - dernierY) > 4) dernierY = y;
}
window.addEventListener('scroll', surDefilement, { passive: true });
surDefilement();
entete?.addEventListener('focusin', () => entete.classList.remove('cache'));

/* ------------------------------------------------------------------
   Menu plein écran (téléphone et tablette)
   ------------------------------------------------------------------ */
const boutonMenu = document.querySelector('[data-ouvrir-menu]');
const menu = document.querySelector('[data-menu-mobile]');
const texteMenu = document.querySelector('[data-texte-menu]');
if (boutonMenu && menu) {
  menu.querySelectorAll('.menu-mobile-item').forEach((el, i) => (el.style.transitionDelay = `${0.18 + i * 0.045}s`));
  const ouvrir = () => {
    menu.hidden = false;
    html.classList.add('menu-ouvert');
    boutonMenu.setAttribute('aria-expanded', 'true');
    texteMenu.textContent = 'Fermer';
    lenis?.stop();
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('ouvert')));
    setTimeout(() => menu.querySelector('a, summary')?.focus({ preventScroll: true }), 350);
  };
  const fermer = (rendreFocus = true) => {
    menu.classList.remove('ouvert');
    html.classList.remove('menu-ouvert');
    boutonMenu.setAttribute('aria-expanded', 'false');
    texteMenu.textContent = 'Menu';
    lenis?.start();
    document.body.style.overflow = '';
    setTimeout(() => { if (!menu.classList.contains('ouvert')) menu.hidden = true; }, reduit ? 0 : 700);
    if (rendreFocus) boutonMenu.focus();
  };
  boutonMenu.addEventListener('click', () => (menu.classList.contains('ouvert') ? fermer() : ouvrir()));
  document.addEventListener('keydown', (e) => {
    if (!menu.classList.contains('ouvert')) return;
    if (e.key === 'Escape') fermer();
    if (e.key === 'Tab') {
      const f = [boutonMenu, ...menu.querySelectorAll('a, summary')].filter((el) => el.offsetParent !== null);
      const premier = f[0], dernier = f[f.length - 1];
      if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier.focus(); }
      else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus(); }
    }
  });
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => fermer(false)));
  window.matchMedia('(min-width: 1320px)').addEventListener('change', (e) => e.matches && menu.classList.contains('ouvert') && fermer(false));
}

/* ------------------------------------------------------------------
   Découpage des textes (en conservant les mots mis en valeur)
   ------------------------------------------------------------------ */
function mots(el) {
  const liste = [];
  el.childNodes.forEach((n) => {
    const classe = n.nodeType === 1 ? n.className : '';
    (n.textContent || '').split(/\s+/).filter(Boolean).forEach((m) => liste.push({ m, classe }));
  });
  return liste;
}
// Texte lu par les lecteurs d'écran (les mots animés, eux, leur sont cachés)
const echapper = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const texteLu = (x) => `<span class="visuellement-cache">${echapper(x)}</span>`;
const motHtml = ({ m, classe }, extra = '') => `<span class="${[classe, extra].filter(Boolean).join(' ')}">${m}</span>`;

function decouperEnLignes(el) {
  const texte = el.textContent.trim().replace(/\s+/g, ' ');
  const liste = mots(el);
  el.innerHTML = liste.map((w) => motHtml(w, 'mot')).join(' ');
  const lignes = [];
  let haut = null;
  el.querySelectorAll('.mot').forEach((m, i) => {
    const top = m.offsetTop;
    if (haut === null || Math.abs(top - haut) > 4) { lignes.push([]); haut = top; }
    lignes[lignes.length - 1].push(liste[i]);
  });
  el.innerHTML = texteLu(texte) + lignes.map((l) => `<span class="ligne-masque" aria-hidden="true"><span>${l.map((w) => motHtml(w)).join(' ')}</span></span>`).join('');
  el.style.visibility = 'visible';
  return el.querySelectorAll('.ligne-masque > span');
}

/* ------------------------------------------------------------------
   Déclencheur fiable : lance une action quand l'élément arrive à
   l'écran, quel que soit l'appareil ou la façon de faire défiler
   ------------------------------------------------------------------ */
const enAttente = new Set();
let verifPlanifiee = false;
function verifierTout() {
  verifPlanifiee = false;
  const h = window.innerHeight || document.documentElement.clientHeight;
  enAttente.forEach((item) => {
    const r = item.el.getBoundingClientRect();
    if (r.top < h * item.seuil && r.bottom > 0) { enAttente.delete(item); item.cb(); }
    else if (r.bottom <= 0) { enAttente.delete(item); item.cb(); } // déjà dépassé : on montre directement
  });
}
const planifier = () => { if (!verifPlanifiee) { verifPlanifiee = true; requestAnimationFrame(verifierTout); } };
window.addEventListener('scroll', planifier, { passive: true });
window.addEventListener('resize', planifier);
setInterval(() => enAttente.size && verifierTout(), 400);
const observateur = 'IntersectionObserver' in window
  ? new IntersectionObserver((entrees) => entrees.forEach((e) => e.isIntersecting && planifier()), { threshold: [0, 0.2, 0.5] })
  : null;
function aLecran(el, cb, seuil = 0.88) {
  enAttente.add({ el, cb, seuil });
  observateur?.observe(el);
  planifier();
}

/* ------------------------------------------------------------------
   Compteurs
   ------------------------------------------------------------------ */
function compter(el, delai = 0) {
  const fin = parseInt(el.dataset.compteur, 10);
  const obj = { v: 0 };
  el.textContent = '0';
  gsap.to(obj, { v: fin, duration: 2.8, delay: delai, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(obj.v)), onComplete: () => (el.textContent = fin) });
  gsap.fromTo(el, { yPercent: 30, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1, delay: delai, ease: 'power3.out' });
}

/* ------------------------------------------------------------------
   Curseur animé et boutons aimantés (ordinateur)
   ------------------------------------------------------------------ */
function curseur() {
  const anneau = document.createElement('div');
  anneau.className = 'curseur';
  const point = document.createElement('div');
  point.className = 'curseur-point';
  document.body.append(anneau, point);
  const ax = gsap.quickTo(anneau, 'x', { duration: 0.55, ease: 'power3' });
  const ay = gsap.quickTo(anneau, 'y', { duration: 0.55, ease: 'power3' });
  const px = gsap.quickTo(point, 'x', { duration: 0.12, ease: 'power3' });
  const py = gsap.quickTo(point, 'y', { duration: 0.12, ease: 'power3' });
  window.addEventListener('pointermove', (e) => {
    ax(e.clientX); ay(e.clientY); px(e.clientX); py(e.clientY);
    anneau.classList.add('visible'); point.classList.add('visible');
  }, { passive: true });
  document.addEventListener('pointerleave', () => { anneau.classList.remove('visible'); point.classList.remove('visible'); });
  document.addEventListener('pointerover', (e) => {
    anneau.classList.toggle('survol', !!e.target.closest('a, button, summary, [data-zoom-photo]'));
  });

  document.querySelectorAll('[data-magnetique]').forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
    const y = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - (r.left + r.width / 2)) * 0.3);
      y((e.clientY - (r.top + r.height / 2)) * 0.4);
    });
    el.addEventListener('pointerleave', () => { x(0); y(0); });
  });
}

/* ------------------------------------------------------------------
   Lancement des animations
   ------------------------------------------------------------------ */
function lancer() {
  if (reduit) {
    document.querySelectorAll('[data-compteur]').forEach((el) => (el.textContent = el.dataset.compteur));
    document.querySelectorAll('[data-rideau]').forEach((el) => el.classList.add('ouvert'));
    document.querySelectorAll('[data-compteurs]').forEach((el) => el.classList.add('compte'));
    return;
  }
  if (pointeurFin) curseur();

  // Bandeau d'accueil
  const bandeau = document.querySelector('[data-bandeau]');
  if (bandeau) {
    const tl = gsap.timeline({ defaults: { ease: EASE } });
    tl.fromTo(bandeau.querySelector('.ac-fond'), { scale: 1.08 }, { scale: 1, duration: 2.4 }, 0);
    gsap.to(bandeau.querySelector('.ac-contenu'), {
      yPercent: -10, opacity: 0.3, ease: 'none',
      scrollTrigger: { trigger: bandeau, start: 'top top', end: 'bottom top', scrub: true },
    });
  }

  // Titres révélés ligne par ligne
  document.querySelectorAll('[data-lignes]:not([data-premier-ecran] [data-lignes])').forEach((el) => {
    const lignes = decouperEnLignes(el);
    aLecran(el, () => gsap.to(lignes, { y: 0, duration: 1.3, ease: EASE, stagger: 0.1 }), 0.9);
  });

  // Mots qui s'illuminent au défilement
  document.querySelectorAll('[data-illumine]').forEach((el) => {
    const texte = el.textContent.trim().replace(/\s+/g, ' ');
    el.innerHTML = texteLu(texte) + mots(el).map((w) => motHtml(w, 'mot-i')).join(' ').replace(/<span/g, '<span aria-hidden="true"');
    gsap.to(el.querySelectorAll('.mot-i'), {
      opacity: 1, stagger: 0.08, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: 0.5 },
    });
  });

  // Apparitions en fondu
  document.querySelectorAll('.apparition:not([data-premier-ecran] .apparition)').forEach((el) => {
    const voisins = [...el.parentElement.children].filter((c) => c.classList.contains('apparition'));
    const rang = Math.max(0, voisins.indexOf(el));
    aLecran(el, () => gsap.to(el, { opacity: 1, y: 0, duration: 1.2, ease: EASE, delay: Math.min(rang, 6) * 0.09, overwrite: true }), 0.92);
  });

  // Révélation des images
  document.querySelectorAll('.revele-image').forEach((el) => {
    const img = el.querySelector('img');
    aLecran(el, () => {
      const tl = gsap.timeline({ defaults: { ease: EASE } });
      tl.to(el, { clipPath: 'inset(0% 0 0 0)', duration: 1.5 }, 0);
      if (img) tl.to(img, { scale: 1, duration: 1.8 }, 0);
    });
  });

  // Rideau couleur soleil qui découvre les photos
  document.querySelectorAll('[data-rideau]').forEach((el) => {
    aLecran(el, () => el.classList.add('ouvert'), 0.85);
  });

  // Parallaxe : photos dans leur cadre
  document.querySelectorAll('img[data-parallaxe]').forEach((img) => {
    gsap.fromTo(img, { yPercent: -7 }, {
      yPercent: 7, ease: 'none',
      scrollTrigger: { trigger: img.closest('.cadre, .appel-media') || img, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  // Parallaxe : éléments qui flottent à des vitesses différentes
  document.querySelectorAll('[data-vitesse]').forEach((el) => {
    const v = parseFloat(el.dataset.vitesse) || 0;
    gsap.fromTo(el, { yPercent: -v }, { yPercent: v, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // Cartes qui s'empilent
  const cartes = [...document.querySelectorAll('[data-pile-carte]')];
  cartes.forEach((carte, i) => {
    const suivante = cartes[i + 1];
    if (!suivante) return;
    const st = { trigger: suivante, start: 'top bottom', end: 'top 20%', scrub: true };
    gsap.to(carte, { scale: 0.92 + i * 0.012, ease: 'none', scrollTrigger: st });
    const ombre = carte.querySelector('[data-pile-ombre]');
    if (ombre) gsap.fromTo(ombre, { opacity: 0 }, { opacity: 0.28, ease: 'none', scrollTrigger: { ...st } });
  });

  // Compteurs
  document.querySelectorAll('[data-compteurs]').forEach((liste) => {
    const nombres = liste.querySelectorAll('[data-compteur]');
    nombres.forEach((el) => (el.textContent = '0'));
    aLecran(liste, () => {
      liste.classList.add('compte');
      nombres.forEach((el, i) => compter(el, 0.25 + i * 0.18));
    }, 0.85);
  });

  // Frise qui se dessine
  document.querySelectorAll('[data-frise]').forEach((frise) => {
    const ligne = frise.querySelector('[data-frise-ligne]');
    const vertical = frise.dataset.frise === 'verticale' || window.matchMedia('(max-width: 899px)').matches;
    if (ligne) {
      gsap.fromTo(ligne, { scaleX: vertical ? 1 : 0, scaleY: vertical ? 0 : 1 }, {
        scaleX: 1, scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: frise, start: 'top 75%', end: 'bottom 70%', scrub: 0.6 },
      });
    }
    frise.querySelectorAll('[data-etape]').forEach((etape) => {
      aLecran(etape, () => etape.classList.add('atteinte'), 0.8);
    });
  });

  // Cartes en relief : elles s'inclinent en suivant la souris
  if (pointeurFin) {
    document.querySelectorAll('[data-tilt]').forEach((carte) => {
      const rx = gsap.quickTo(carte, 'rotationX', { duration: 0.6, ease: 'power3.out' });
      const ry = gsap.quickTo(carte, 'rotationY', { duration: 0.6, ease: 'power3.out' });
      const ty = gsap.quickTo(carte, 'y', { duration: 0.6, ease: 'power3.out' });
      gsap.set(carte, { transformPerspective: 1000 });
      carte.addEventListener('pointerenter', () => { carte.classList.add('incline'); ty(-10); });
      carte.addEventListener('pointermove', (e) => {
        const r = carte.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        ry((px - 0.5) * 16);
        rx((0.5 - py) * 12);
        carte.style.setProperty('--gx', `${px * 100}%`);
        carte.style.setProperty('--gy', `${py * 100}%`);
      });
      carte.addEventListener('pointerleave', () => { carte.classList.remove('incline'); rx(0); ry(0); ty(0); });
    });
  }
  // Sur téléphone : les cartes pivotent doucement en entrant dans l'écran
  gsap.matchMedia().add('(max-width: 1023px), (pointer: coarse)', () => {
    const cartes = gsap.utils.toArray('[data-tilt]').filter((c) => c.closest('.nc-defilement'));
    if (!cartes.length) return;
    gsap.set(cartes, { transformPerspective: 1000 });
    const piste = cartes[0].closest('.nc-defilement');
    const maj = () => {
      const centre = window.innerWidth / 2;
      cartes.forEach((c) => {
        const r = c.getBoundingClientRect();
        const d = Math.max(-1, Math.min(1, (r.left + r.width / 2 - centre) / window.innerWidth));
        gsap.to(c, { rotationY: d * -18, scale: 1 - Math.abs(d) * 0.06, duration: 0.4, ease: 'power2.out', overwrite: 'auto' });
      });
    };
    piste?.addEventListener('scroll', maj, { passive: true });
    maj();
    return () => piste?.removeEventListener('scroll', maj);
  });

  // Défilement horizontal des cartes (ordinateur)
  const mm = gsap.matchMedia();
  mm.add('(min-width: 1024px) and (pointer: fine)', () => {
    document.querySelectorAll('[data-horizontal]').forEach((zone) => {
      const piste = zone.querySelector('[data-piste]');
      if (!piste) return;
      zone.classList.add('horizontal-actif');
      const distance = () => Math.max(0, piste.scrollWidth - zone.clientWidth);
      gsap.to(piste, {
        x: () => -distance(), ease: 'none',
        scrollTrigger: {
          trigger: zone,
          start: () => (zone.offsetHeight > window.innerHeight ? 'bottom bottom' : 'center center'),
          end: () => `+=${distance()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1,
        },
      });
      return () => zone.classList.remove('horizontal-actif');
    });
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
}

// Les animations se préparent une fois le haut de page affiché (polices et
// photos chargées), pour que la page apparaisse au plus vite sur téléphone.
const polices = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
const chargee = document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => window.addEventListener('load', r, { once: true }));
const auRepos = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 800 }) : setTimeout(r, 1)));
Promise.race([Promise.all([polices, chargee]), new Promise((r) => setTimeout(r, 2500))]).then(auRepos).then(lancer);
