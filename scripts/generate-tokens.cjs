#!/usr/bin/env node
/**
 * Generate CSS variables from design tokens JSON
 *
 * Usage:
 *   node generate-tokens.cjs --config tokens.json -o tokens.css
 *   node generate-tokens.cjs --config tokens.json --format tailwind
 */

const fs = require('fs');
const path = require('path');

/**
 * Parse command line arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    config: null,
    output: null,
    format: 'css' // css | tailwind
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--config' || args[i] === '-c') {
      options.config = args[++i];
    } else if (args[i] === '--output' || args[i] === '-o') {
      options.output = args[++i];
    } else if (args[i] === '--palettes-out') {
      options.palettesOut = args[++i];
    } else if (args[i] === '--format' || args[i] === '-f') {
      options.format = args[++i];
    } else if (args[i] === '--help' || args[i] === '-h') {
      console.log(`
Usage: node generate-tokens.cjs [options]

Options:
  -c, --config <file>   Input JSON token file (required)
  -o, --output <file>   Output file (default: stdout)
  -f, --format <type>   Output format: css | tailwind (default: css)
  -h, --help            Show this help
      `);
      process.exit(0);
    }
  }

  return options;
}

/**
 * Resolve token references.
 *   {primitive.color.ink.950}        → vrijednost tokena (rekurzivno)
 *   {primitive.color.ink.950@0.86}   → ista boja (hex) kao rgba(r, g, b, 0.86)
 * Reference mogu stajati i unutar duljeg teksta (gradijenti, sjene).
 */
function hexToRgba(hex, alpha) {
  const h = String(hex).trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) {
    throw new Error(`Prozirnost (@${alpha}) radi samo s hex bojom, a dobiveno je: ${hex}`);
  }
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function lookup(refPath, tokens) {
  let result = tokens;
  for (const key of refPath.split('.')) result = result?.[key];
  if (result && typeof result === 'object' && result.$value !== undefined) return result.$value;
  return typeof result === 'string' || typeof result === 'number' ? result : undefined;
}

function resolveReference(value, tokens, depth = 0) {
  if (typeof value !== 'string' || !value.includes('{')) return value;
  if (depth > 20) throw new Error(`Kružna referenca: ${value}`);
  return value.replace(/\{([a-zA-Z0-9_.-]+)(?:@([0-9.]+))?\}/g, (match, refPath, alpha) => {
    const found = lookup(refPath, tokens);
    if (found === undefined) return match;
    const resolved = resolveReference(found, tokens, depth + 1);
    return alpha ? hexToRgba(resolved, alpha) : resolved;
  });
}

/**
 * Convert token name to CSS variable name
 */
function toCssVarName(path) {
  return '--' + path.join('-').replace(/\./g, '-');
}

/**
 * Flatten tokens into CSS variables
 */
function flattenTokens(obj, tokens, prefix = [], result = {}) {
  for (const [key, value] of Object.entries(obj)) {
    const currentPath = [...prefix, key];

    if (value && typeof value === 'object') {
      if (value.$value !== undefined) {
        // This is a token
        const cssVar = toCssVarName(currentPath);
        const resolvedValue = resolveReference(value.$value, tokens);
        result[cssVar] = resolvedValue;
      } else {
        // Recurse into nested object
        flattenTokens(value, tokens, currentPath, result);
      }
    }
  }

  return result;
}

/** Duboko spajanje (paleta preko osnovnih tokena). */
function deepMerge(base, over) {
  const out = Array.isArray(base) ? [...base] : { ...base };
  for (const [k, v] of Object.entries(over || {})) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && base?.[k] && typeof base[k] === 'object' ? deepMerge(base[k], v) : v;
  }
  return out;
}

function flattenAll(tokens) {
  return {
    primitive: flattenTokens(tokens.primitive || {}, tokens, ['primitive']),
    semantic: flattenTokens(tokens.semantic || {}, tokens, []),
    component: flattenTokens(tokens.component || {}, tokens, []),
  };
}

const block = (selector, vars) => `${selector} {\n${Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}\n`;

/** Listovi (putanje) jedne grane tokena, bez $-ključeva. */
function leafPaths(obj, prefix = '') {
  const out = [];
  for (const [k, v] of Object.entries(obj || {})) {
    if (k.startsWith('$')) continue;
    if (v && typeof v === 'object' && v.$value === undefined) out.push(...leafPaths(v, `${prefix}${k}.`));
    else out.push(prefix + k);
  }
  return out.sort();
}

const LITERAL_COLOR = /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/;

/**
 * Palete: svaka zadaje PUNI skup uloga boja (iste ključeve kao osnovna) i samo doslovne boje.
 * Semantički i komponentni sloj smiju boje samo referencirati. Sve drugo je greška, jer bi se
 * boja jedne palete potiho pojavila u drugoj.
 */
function preparePalettes(tokens) {
  const { palettes = {}, ...rest } = tokens;
  const ids = Object.keys(palettes).filter((k) => !k.startsWith('$'));
  if (!ids.length) return { rest, base: rest, list: [], defaultId: null };
  const defaultId = palettes.$default || ids[0];
  const def = palettes[defaultId];
  if (!def) throw new Error(`palettes.$default = "${defaultId}" ne postoji`);
  const errors = [];
  const roles = leafPaths(def.color);
  for (const id of ids) {
    const got = leafPaths(palettes[id].color);
    const missing = roles.filter((r) => !got.includes(r));
    const extra = got.filter((r) => !roles.includes(r));
    if (missing.length) errors.push(`paleta ${id}: nedostaju uloge ${missing.join(', ')}`);
    if (extra.length) errors.push(`paleta ${id}: nepoznate uloge ${extra.join(', ')}`);
    for (const r of got) {
      const v = r.split('.').reduce((o, k) => o?.[k], palettes[id].color)?.$value;
      if (typeof v !== 'string' || v.includes('{')) errors.push(`paleta ${id}: ${r} mora biti doslovna boja, a ne ${v}`);
    }
  }
  const scan = (obj, where) => {
    for (const p of leafPaths(obj)) {
      const v = p.split('.').reduce((o, k) => o?.[k], obj)?.$value;
      if (typeof v === 'string' && LITERAL_COLOR.test(v)) errors.push(`${where}.${p}: boja je zapisana izravno (${v}); koristi ulogu iz palete`);
    }
  };
  scan(rest.semantic, 'semantic');
  scan(rest.component, 'component');
  scan(rest.primitive?.color, 'primitive.color');
  for (const id of ids) {
    scan(palettes[id].semantic, `palettes.${id}.semantic`);
    scan(palettes[id].component, `palettes.${id}.component`);
  }
  if (errors.length) throw new Error('Tokeni nisu ispravni:\n  - ' + errors.join('\n  - '));

  const withPalette = (p) =>
    deepMerge(rest, {
      primitive: { color: p.color },
      semantic: deepMerge(def.semantic || {}, p.semantic || {}),
      component: deepMerge(def.component || {}, p.component || {}),
    });
  const base = withPalette(def);
  const visible = ids.filter((id) => !palettes[id].$hidden);
  const others = visible.filter((id) => id !== defaultId).map((id) => ({ id, palette: palettes[id], tokens: withPalette(palettes[id]) }));
  return { rest, base, others, defaultId, visible, palettes };
}

/**
 * Generate CSS output.
 * Osnovna paleta ide u :root; svaka druga (vidljiva) u :root[data-paleta="…"], samo varijable koje se razlikuju.
 */
function generateCSS(tokens) {
  const { base: baseTokens, others = [] } = preparePalettes(tokens);
  const base = flattenAll(baseTokens);
  const darkSemantic = flattenTokens(tokens.dark?.semantic || {}, tokens, []);

  let css = `/* Design Tokens - Auto-generated */
/* Do not edit directly - modify tokens.json instead */

/* === PRIMITIVES === */
${block(':root', base.primitive)}
/* === SEMANTIC === */
${block(':root', base.semantic)}
/* === COMPONENTS === */
${block(':root', base.component)}`;

  for (const { id, palette, tokens: merged } of others) {
    const flat = flattenAll(merged);
    const diff = {};
    for (const layer of ['primitive', 'semantic', 'component']) {
      for (const [k, v] of Object.entries(flat[layer])) if (base[layer][k] !== v) diff[k] = v;
    }
    css += `\n/* === PALETA ${id.toUpperCase()}${palette.$name ? ` — ${palette.$name}` : ''} === */\n${block(`:root[data-paleta="${id}"]`, diff)}`;
  }

  if (Object.keys(darkSemantic).length > 0) {
    css += `
/* === DARK MODE === */
${block('.dark', darkSemantic)}`;
  }

  return css;
}

/** Popis vidljivih paleta za kod (prekidač, boja preglednika, favicon, OG slika) — bez ručno prepisanih boja. */
function generatePaletteList(tokens) {
  const { visible = [], defaultId, palettes = {}, base, others = [] } = preparePalettes(tokens);
  const pick = (merged) => {
    const flat = flattenAll(merged);
    return {
      background: flat.semantic['--background'],
      foreground: flat.semantic['--foreground'],
      accent: flat.semantic['--accent'],
      plane: flat.semantic['--plane'],
    };
  };
  const byId = Object.fromEntries(others.map((o) => [o.id, o.tokens]));
  return {
    default: defaultId,
    list: visible.map((id) => ({ id, name: palettes[id].$name || id, ...pick(id === defaultId ? base : byId[id]) })),
  };
}

/**
 * Generate Tailwind config output
 */
function generateTailwind(tokens) {
  const semantic = flattenTokens(tokens.semantic || {}, tokens, []);

  // Extract colors for Tailwind
  const colors = {};
  for (const [key, value] of Object.entries(semantic)) {
    if (key.includes('color')) {
      const name = key.replace('--color-', '').replace(/-/g, '.');
      colors[name] = `var(${key})`;
    }
  }

  return `// Tailwind color config - Auto-generated
// Add to tailwind.config.ts theme.extend.colors

module.exports = {
  colors: ${JSON.stringify(colors, null, 2).replace(/"/g, "'")}
};
`;
}

/**
 * Main
 */
function main() {
  const options = parseArgs();

  if (!options.config) {
    console.error('Error: --config is required');
    process.exit(1);
  }

  // Resolve config path
  const configPath = path.resolve(process.cwd(), options.config);

  if (!fs.existsSync(configPath)) {
    console.error(`Error: Config file not found: ${configPath}`);
    process.exit(1);
  }

  // Read and parse tokens
  const tokens = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

  // Generate output
  let output;
  if (options.format === 'tailwind') {
    output = generateTailwind(tokens);
  } else {
    output = generateCSS(tokens);
  }

  if (options.palettesOut) {
    const outPath = path.resolve(process.cwd(), options.palettesOut);
    fs.writeFileSync(outPath, JSON.stringify(generatePaletteList(tokens), null, 2) + '\n');
    console.log(`Generated: ${outPath}`);
  }

  // Write output
  if (options.output) {
    const outputPath = path.resolve(process.cwd(), options.output);
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, output);
    console.log(`Generated: ${outputPath}`);
  } else {
    console.log(output);
  }
}

main();
