import { defineConfig } from 'astro/config';
import { readdirSync, readFileSync, writeFileSync, renameSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Après la construction : les fichiers techniques sont rangés dans « fichiers/ »
// et les noms internes sont raccourcis, pour un code de page propre et neutre.
function nettoyage() {
  return {
    name: 'nettoyage',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const racine = fileURLToPath(dir);
        const ancien = join(racine, '_astro');
        const nouveau = join(racine, 'fichiers');
        const renommes = [];
        if (existsSync(ancien)) {
          renameSync(ancien, nouveau);
          for (const nom of readdirSync(nouveau)) {
            if (/astro/i.test(nom)) {
              const propre = nom.replace(/\.astro_astro_type_script_index_\d+_lang/g, '').replace(/astro/gi, 'x');
              renameSync(join(nouveau, nom), join(nouveau, propre));
              renommes.push([nom, propre]);
            }
          }
        }
        const parcourir = (d) => {
          for (const nom of readdirSync(d)) {
            const p = join(d, nom);
            if (statSync(p).isDirectory()) { parcourir(p); continue; }
            if (!/\.(html|css|js|xml|json|txt)$/.test(nom)) continue;
            let s = readFileSync(p, 'utf8');
            const avant = s;
            s = s.replaceAll('/_astro/', '/fichiers/').replaceAll('data-astro-cid-', 'data-c-');
            for (const [a, b] of renommes) s = s.replaceAll(a, b);
            if (s !== avant) writeFileSync(p, s);
          }
        };
        parcourir(racine);

        // Plan du site pour les moteurs de recherche (sitemap.xml et robots.txt)
        const site = 'https://www.csm-mada.mg';
        const pages = [];
        const lister = (d, chemin) => {
          for (const nom of readdirSync(d)) {
            const p = join(d, nom);
            if (statSync(p).isDirectory()) { if (nom !== 'fichiers' && nom !== 'videos' && nom !== 'merci') lister(p, `${chemin}${nom}/`); }
            else if (nom === 'index.html') pages.push(chemin);
          }
        };
        lister(racine, '/');
        pages.sort();
        const urls = pages.map((c) => `  <url><loc>${site}${c}</loc></url>`).join('\n');
        writeFileSync(join(racine, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
        writeFileSync(join(racine, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
      },
    },
  };
}

export default defineConfig({
  site: 'https://www.csm-mada.mg',
  trailingSlash: 'always',
  compressHTML: true,
  devToolbar: { enabled: false },
  image: { responsiveStyles: false },
  build: { format: 'directory', inlineStylesheets: 'always' },
  integrations: [nettoyage()],
});
