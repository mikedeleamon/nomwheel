// Imports a TypeScript module, and the modules it imports by relative path, from a plain Node script.
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const cache = new Map();

function moduleUrl(file) {
  if (!cache.has(file.href)) {
    const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    const js = outputText.replace(/(from\s+)(['"])(\.\.?\/[^'"]+)\2/g, (_, from, q, spec) => `${from}${q}${moduleUrl(new URL(`${spec}.ts`, file))}${q}`);
    cache.set(file.href, `data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
  }
  return cache.get(file.href);
}

export const loadTs = (file) => import(moduleUrl(file));
