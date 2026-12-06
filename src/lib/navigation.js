import { t } from './contenu.js';
const m = t.menu;
const s = (o) => String(o).trim();

export const navigation = [
  { libelle: s(m.accueil), href: '/' },
  {
    libelle: s(m.csm),
    href: '/le-csm/',
    sous: [
      { libelle: s(m.csm_sous.presentation), href: '/le-csm/#presentation' },
      { libelle: s(m.csm_sous.histoire), href: '/le-csm/#histoire' },
      { libelle: s(m.csm_sous.mission), href: '/le-csm/#mission' },
      { libelle: s(m.csm_sous.valeurs), href: '/le-csm/#valeurs' },
      { libelle: s(m.csm_sous.chiffres), href: '/le-csm/#chiffres' },
      { libelle: s(m.csm_sous.fondatrice), href: '/le-csm/les-mots-de-la-fondatrice/' },
    ],
  },
  {
    libelle: s(m.actions),
    href: '/nos-actions/',
    sous: [
      { libelle: s(m.actions_sous.services), href: '/nos-actions/services-du-nouveau-centre/' },
      { libelle: s(m.actions_sous.education), href: '/nos-actions/#education' },
      { libelle: s(m.actions_sous.formation), href: '/nos-actions/#formation' },
      { libelle: s(m.actions_sous.accompagnement), href: '/nos-actions/#accompagnement' },
      { libelle: s(m.actions_sous.agr), href: '/nos-actions/#activites-generatrices-de-revenus' },
      { libelle: s(m.actions_sous.plaidoyer), href: '/nos-actions/#sensibilisation' },
    ],
  },
  {
    libelle: s(m.infrastructures),
    href: '/infrastructures/',
    sous: [
      { libelle: s(m.infrastructures_sous.ambohibao), href: '/infrastructures/#ambohibao' },
      { libelle: s(m.infrastructures_sous.analamahitsy), href: '/infrastructures/#analamahitsy' },
      { libelle: s(m.infrastructures_sous.ambohidrano), href: '/infrastructures/#ambohidrano' },
    ],
  },
  { libelle: s(m.partenaires), href: '/marraines-et-partenaires/' },
  { libelle: s(m.actualites), href: '/actualites/' },
  { libelle: s(m.galerie), href: '/galerie/' },
  { libelle: s(m.soutenir), href: '/nous-soutenir/', bouton: true },
  { libelle: s(m.contact), href: '/contact/' },
];
