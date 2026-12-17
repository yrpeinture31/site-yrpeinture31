// Lance Lighthouse (mobile) avec Chrome installé. Usage : node tests/lighthouse.mjs URL sortie.json
import { execSync } from 'node:child_process';
import fs from 'node:fs';
const [url, out] = process.argv.slice(2);
try { execSync(`npx -y lighthouse@12 "${url}" --chrome-flags="--headless=new" --form-factor=mobile --output=json --output-path="${out}" --quiet`, { stdio: 'inherit' }); } catch (e) { if (!fs.existsSync(out)) throw e; }
const r = JSON.parse(fs.readFileSync(out, 'utf8'));
const c = r.categories, a = r.audits;
console.log(url, Object.keys(c).map(k => k + ':' + Math.round(c[k].score * 100)).join(' '), '| LCP', a['largest-contentful-paint'].displayValue, '| CLS', a['cumulative-layout-shift'].displayValue, '| TBT', a['total-blocking-time'].displayValue);
