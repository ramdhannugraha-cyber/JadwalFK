import fs from 'fs';
import path from 'path';

function walk(dir: string) {
  let results: string[] = [];
  const list = fs.readdirSync(dir);
  list.forEach((file) => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else {
      if (file.endsWith('.tsx') || file.endsWith('.ts')) {
        results.push(file);
      }
    }
  });
  return results;
}

const files = walk(path.join(__dirname, 'src', 'app'));

const replacements = [
  { regex: /bg-slate-900\/80/g, replacement: 'bg-[var(--bg-overlay)]' },
  { regex: /bg-slate-900\/50/g, replacement: 'bg-[var(--bg-surface)]' },
  { regex: /bg-slate-800\/50/g, replacement: 'bg-[var(--bg-card-hover)]' },
  { regex: /bg-slate-800\/30/g, replacement: 'bg-[var(--bg-card-hover)]' },
  { regex: /bg-slate-700\/50/g, replacement: 'bg-[var(--bg-card-hover)]' },
  { regex: /bg-slate-900/g, replacement: 'bg-[var(--bg-surface)]' },
  { regex: /bg-slate-800/g, replacement: 'bg-[var(--bg-card)]' },
  { regex: /bg-slate-700/g, replacement: 'bg-[var(--bg-card-hover)]' },
  
  { regex: /border-slate-800\/50/g, replacement: 'border-[var(--border)]' },
  { regex: /border-slate-700\/50/g, replacement: 'border-[var(--border)]' },
  { regex: /border-slate-700/g, replacement: 'border-[var(--border)]' },
  
  { regex: /text-slate-200/g, replacement: 'text-[var(--text-primary)]' },
  { regex: /text-slate-300/g, replacement: 'text-[var(--text-primary)]' },
  { regex: /text-slate-400/g, replacement: 'text-[var(--text-secondary)]' },
  { regex: /text-slate-500/g, replacement: 'text-[var(--text-muted)]' },
  
  // also fix some hover states
  { regex: /hover:bg-slate-800\/50/g, replacement: 'hover:bg-[var(--bg-card-hover)]' },
  { regex: /hover:bg-slate-700\/50/g, replacement: 'hover:bg-[var(--bg-card-hover)]' },
  { regex: /hover:bg-slate-700/g, replacement: 'hover:bg-[var(--bg-card-hover)]' },
  { regex: /hover:bg-slate-800/g, replacement: 'hover:bg-[var(--bg-card)]' },
];

let changedCount = 0;

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;
  
  for (const { regex, replacement } of replacements) {
    content = content.replace(regex, replacement);
  }
  
  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    changedCount++;
  }
}

console.log(`Replaced hardcoded colors in ${changedCount} files.`);
