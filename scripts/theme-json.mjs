// Prints the theme registry (src/theme/themes.ts) as JSON, for scripts that aren't TypeScript
// (scripts/make-icons.py). Usage: node scripts/theme-json.mjs
import { loadTs } from './load-ts.mjs';

const { THEMES } = await loadTs(new URL('../src/theme/themes.ts', import.meta.url));
process.stdout.write(JSON.stringify(THEMES));
