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
const fichiers = import.meta.glob('/src/assets/photos/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true });
export function photo(valeur) {
  const nom = nomFichier(valeur);
  if (!nom) return null;
  const mod = fichiers[`/src/assets/photos/${nom}`];
  if (!mod) return null;
  const infos = photosListe.find((p) => nomFichier(p.fichier) === nom) || {};
  return {
    src: mod.default,
    alt: infos.description || '',
    legende: infos.legende || '',
    categorie: infos.categorie || '',
    fichier: nom,
  };
}
export const toutesLesPhotos = () => photosListe.map((p) => photo(p.fichier)).filter(Boolean);

/* Articles d'actualité : un fichier Markdown par article dans contenu/actualites. */
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const dateLongue = (d) => {
  const x = new Date(d);
  return `${x.getUTCDate() === 1 ? '1er' : x.getUTCDate()} ${MOIS[x.getUTCMonth()]} ${x.getUTCFullYear()}`;
};
const slugifier = (s) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, '-').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function articles() {
  const dossier = path.join(racine, 'contenu', 'actualites');
  return fs
    .readdirSync(dossier)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const brut = fs.readFileSync(path.join(dossier, f), 'utf8');
      const m = brut.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
      const meta = m ? chargerYaml(m[1]) || {} : {};
      const corps = m ? m[2] : brut;
      const date = new Date(meta.date);
      return {
        titre: String(meta.titre || '').trim(),
        date,
        dateIso: date.toISOString().slice(0, 10),
        dateTexte: dateLongue(date),
        annee: date.getUTCFullYear(),
        categorie: String(meta.categorie || '').trim(),
        resume: String(meta.resume || '').trim(),
        photo: photo(meta.photo),
        // Photos supplémentaires (facultatif) : affichées en mosaïque dans l'article
        galerie: (Array.isArray(meta.galerie) ? meta.galerie : []).map((n) => photo(n)).filter(Boolean),
        paragraphes: paras(corps),
        slug: slugifier(String(meta.titre || f.replace(/\.md$/, ''))),
      };
    })
    .filter((a) => a.titre && !isNaN(a.date))
    .sort((a, b) => b.date - a.date);
}

/* Met en valeur un morceau de texte (italique coloré). Si le morceau
   n'existe plus dans le texte, le texte s'affiche simplement sans mise en valeur. */
const echapper = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function accent(texte, morceau, classe = 'accent') {
  const tx = String(texte ?? '').trim();
  const i = morceau ? tx.lastIndexOf(morceau) : -1;
  if (i < 0) return echapper(tx);
  return echapper(tx.slice(0, i)) + `<span class="${classe}">${echapper(morceau)}</span>` + echapper(tx.slice(i + morceau.length));
}
