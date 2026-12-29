// The upload removes pages that were deleted in the admin. Everything else on the server that is not
// part of this website, such as the folder of a subdomain, must never be touched. This writes one
// --exclude for each of those. It prints only counts because the log is public.
import fs from 'node:fs';
const [list, dist, out] = process.argv.slice(2);
const ours = new Set(fs.readdirSync(dist));
const top = new Map();
for (const f of fs.readFileSync(list, 'utf8').split('\n').filter(Boolean)) {
  const [head, ...rest] = f.split('/');
  if (!top.has(head)) top.set(head, []);
  top.get(head).push(rest.join('/'));
}
let kept = 0, removed = 0;
const rules = [];
for (const [name, files] of top) {
  if (ours.has(name)) continue;
  // A deleted page is a folder with nothing but its index.html
  if (files.length === 1 && files[0] === 'index.html') { removed++; continue; }
  if (/["\\$`\r\n]/.test(name)) { console.log('::error::A file on the server has an unusual name, so nothing was uploaded'); process.exit(1); }
  kept++;
  const safe = name.replace(/[.*+?^{}()|[\]]/g, '[$&]').replace('[^]', '.').replace('[[]', '.').replace('[]]', '.');
  rules.push(`--exclude "^${safe}(/|$)"`);
}
fs.writeFileSync(out, rules.join(' '));
console.log(`Deleted pages to remove: ${removed}. Other items on the server, left alone: ${kept}.`);
