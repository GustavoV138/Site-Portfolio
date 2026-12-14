import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import axe from 'axe-core';

const browserRoot = path.resolve('dist/site-portfolio/browser');
const routes = [
  'index.html',
  'playground/clinical-scheduling-api/index.html',
  'playground/mini-crm/index.html',
];
let violations = 0;

for (const route of routes) {
  const file = path.join(browserRoot, route);
  if (!fs.existsSync(file)) {
    console.error(`Arquivo não encontrado: ${route}`);
    process.exitCode = 1;
    continue;
  }
  const html = fs.readFileSync(file, 'utf8');
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'http://localhost/' });
  dom.window.eval(axe.source);
  const result = await dom.window.axe.run();
  const routeViolations = result.violations;
  console.log(`${route}: ${routeViolations.length} violations`);
  for (const violation of routeViolations) {
    console.log(`  ${violation.id} (${violation.impact}): ${violation.help}`);
    for (const node of violation.nodes) {
      console.log(`    ${node.html}`);
      console.log(`    ${node.failureSummary}`);
    }
  }
  violations += routeViolations.length;
  dom.window.close();
}

if (violations) process.exitCode = 1;
