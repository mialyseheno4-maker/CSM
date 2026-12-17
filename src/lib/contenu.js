import fs from 'node:fs';
import path from 'node:path';
import { load as chargerYaml } from 'js-yaml';

const racine = process.cwd();
const lire = (f) => chargerYaml(fs.readFileSync(path.join(racine, 'contenu', f), 'utf8'));

/* Textes : un fichier par page dans contenu/textes (accueil.yaml -> t.accueil). */
const dossierTextes = path.join(racine, 'contenu', 'textes');
export const t = Object.fromEntries(
  fs
    .readdirSync(dossierTextes)
    .filter((f) => /\.ya?ml$/.test(f))
    .map((f) => [f.replace(/\.ya?ml$/, ''), chargerYaml(fs.readFileSync(path.join(dossierTextes, f), 'utf8')) ?? {}])
);

/* Nom de fichier seul : « /photos/ecole.jpg » -> « ecole.jpg ». */
export const nomFichier = (v) => String(v ?? '').trim().split('/').pop();

const photosListe = lire('photos.yaml')?.photos || [];

/* Découpe un texte en paragraphes (ligne vide = nouveau paragraphe). */
export const paras = (texte) =>
  String(texte ?? '')
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean);

export const vide = (texte) => !String(texte ?? '').trim();
export const oui = (v) => v === true || String(v).trim().toLowerCase() === 'oui';

/* Fichiers images (optimisés automatiquement par Astro). */
/* Les photos peuvent aussi être rangées dans des sous-dossiers (par exemple
   src/assets/photos/fondatrice) : on les retrouve par leur nom de fichier. */
const fichiers = Object.fromEntries(
  Object.entries(import.meta.glob('/src/assets/photos/**/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true })).map(([chemin, mod]) => [nomFichier(chemin), mod])
);
export function photo(valeur) {
  const nom = nomFichier(valeur);
  if (!nom) return null;
  const mod = fichiers[nom];
  if (!mod) return null;
  const infos = photosListe.find((p) => nomFichier(p.fichier) === nom) || {};
  return {
    src: mod.default,
    alt: infos.description || '',
    legende: infos.legende || '',
    galerie: infos.galerie === true,
    fichier: nom,
  };
}
export const toutesLesPhotos = () => photosListe.map((p) => photo(p.fichier)).filter(Boolean);

/* Met en valeur un morceau de texte (italique coloré). Si le morceau
   n'existe plus dans le texte, le texte s'affiche simplement sans mise en valeur. */
const echapper = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function accent(texte, morceau, classe = 'accent') {
  const tx = String(texte ?? '').trim();
  const i = morceau ? tx.lastIndexOf(morceau) : -1;
  if (i < 0) return echapper(tx);
  return echapper(tx.slice(0, i)) + `<span class="${classe}">${echapper(morceau)}</span>` + echapper(tx.slice(i + morceau.length));
}
