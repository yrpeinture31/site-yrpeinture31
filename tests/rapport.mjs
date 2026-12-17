// Rassemble les résultats de la surveillance en un rapport Markdown court.
// Usage : node tests/rapport.mjs sortie.md
import fs from 'node:fs';
const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const live = read('rapports/tmp/check-live.json');
const pw = read('rapports/tmp/playwright.json');
const lhs = [['accueil', read('rapports/tmp/lighthouse-index.json')], ['réalisations', read('rapports/tmp/lighthouse-realisations.json')]].filter(x => x[1]?.categories);
const repair = fs.existsSync('rapports/tmp/reparation.txt') ? fs.readFileSync('rapports/tmp/reparation.txt', 'utf8').trim() : '';
const now = new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris' });
const fails = [];
let passed = 0, failed = 0, skipped = 0;
function walk(s) { for (const sp of s.specs || []) for (const t of sp.tests) { const st = t.results.at(-1)?.status; if (t.status === 'skipped' || st === 'skipped') skipped++; else if (t.status === 'expected' || t.status === 'flaky') passed++; else { failed++; fails.push(`${t.projectName} – ${sp.title} : ${(t.results.at(-1)?.error?.message || '').split('\n')[0].replace(/\u001b\[\d+m/g, '').slice(0, 160)}`); } } for (const c of s.suites || []) walk(c); }
if (pw) for (const s of pw.suites || []) walk(s);
const critical = [...(live?.critical || [])];
const visualOnly = fails.length && fails.every(f => /référence visuelle/.test(f));
if (failed && !visualOnly) critical.push(`${fails.filter(f => !/référence visuelle/.test(f)).length} test(s) du site en échec`);
const ok = critical.length === 0;
let md = `# Surveillance du site – ${now}\n\n**État : ${ok ? '✅ tout fonctionne' : '❌ problème à corriger'}**\n\n`;
if (repair) md += `**Réparation automatique :** ${repair}\n\n`;
if (critical.length) md += `## Problèmes critiques\n${critical.map(c => '- ' + c).join('\n')}\n\n`;
const warns = [...(live?.warnings || []), ...(visualOnly ? ['Changement visuel de la page d’accueil (normal si le site a été modifié)'] : [])];
if (warns.length) md += `## À surveiller\n${warns.map(c => '- ' + c).join('\n')}\n\n`;
md += `## Tests\n- Contrôle des fichiers publiés : ${live ? (live.ok ? 'OK' : 'en échec') : 'non exécuté'}\n- Tests navigateur (téléphone, iPhone, ordinateur) : ${pw ? `${passed} réussis, ${failed} en échec, ${skipped} ignorés` : 'non exécutés'}\n`;
for (const i of live?.infos || []) md += `- ${i}\n`;
if (fails.length) md += `\n### Tests en échec\n${fails.slice(0, 20).map(f => '- ' + f).join('\n')}\n`;
if (lhs.length) {
  md += `\n## Performances (Lighthouse, téléphone)\n`;
  for (const [nom, r] of lhs) {
    const c = r.categories, a = r.audits, sc = k => c[k].score == null ? 'n/d' : Math.round(c[k].score * 100);
    const noLcp = a['largest-contentful-paint'].score == null;
    md += `- ${nom} : Performance ${noLcp ? 'non mesurable (Lighthouse ne trouve pas d’élément principal)' : sc('performance')} · Accessibilité ${sc('accessibility')} · Bonnes pratiques ${sc('best-practices')} · SEO ${sc('seo')}${noLcp ? '' : ` · LCP ${a['largest-contentful-paint'].displayValue}`} · CLS ${a['cumulative-layout-shift'].displayValue}\n`;
  }
}
fs.writeFileSync(process.argv[2] || 'rapports/tmp/rapport.md', md);
fs.writeFileSync('rapports/tmp/etat.txt', ok ? 'ok' : 'critique');
console.log(md);
