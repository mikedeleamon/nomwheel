// Prints the theme registry (src/theme/themes.ts) as JSON, for scripts that aren't TypeScript
// (scripts/make-icons.py). Usage: node scripts/theme-json.mjs
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const src = readFileSync(new URL('../src/theme/themes.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { THEMES } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
process.stdout.write(JSON.stringify(THEMES));
