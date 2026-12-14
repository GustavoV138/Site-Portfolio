import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const ignoreTodos = process.argv.includes('--ignore-todos');
const roots = [
  path.join(root, 'public'),
  path.join(root, 'src', 'app', 'data'),
  path.join(root, 'src', 'environments', 'environment.prod.ts'),
];
const placeholderPattern = /TODO(?::|\b)|placeholder conhecido|TODO\.example|TODO\.|\/TODO\b/gi;
const found = [];

function checkFile(fullPath) {
  const text = fs.readFileSync(fullPath, 'utf8');
  text.split(/\r?\n/).forEach((line, index) => {
    if (placeholderPattern.test(line)) {
      found.push(`${path.relative(root, fullPath)}:${index + 1}: ${line.trim()}`);
    }
    placeholderPattern.lastIndex = 0;
  });
}

function walk(targetPath) {
  if (!fs.existsSync(targetPath)) return;
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    checkFile(targetPath);
    return;
  }
  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    const fullPath = path.join(targetPath, entry.name);
    if (entry.isDirectory()) walk(fullPath);
    else if (entry.isFile()) checkFile(fullPath);
  }
}

roots.forEach(walk);
if (found.length) {
  console.error(`Pendências encontradas (${found.length}):\n${found.join('\n')}`);
  if (!ignoreTodos) process.exit(1);
}
