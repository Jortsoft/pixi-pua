import { puaSources } from '../generated/puaSources';
import { maskLiterals, mentions, references } from './references';
import { Block, splitBlocks, stripLeadingComments } from './scanner';

export interface Component {
  name: string;
  exports: string[];
}

interface Module {
  path: string;
  blocks: Block[];
}

interface Library {
  modules: Module[];
  declared: Map<string, Block>;
  core: Set<Block>;
}

type Follow = (dependency: Block) => boolean;

export const CORE_FILE = 'pua-core';

const MODULE_ORDER = [
  'types.ts',
  'core/easing.ts',
  'core/engine.ts',
  'core/keyframes.ts',
  'core/rest.ts',
  'core/fade.ts',
  'core/options.ts',
  'core/geometry.ts',
  'core/shaders.ts',
  'core/compat.ts',
  'core/filters.ts',
  'animations/presets.ts',
  'animations/popup.ts',
  'animations/button.ts',
  'animations/tutorial.ts',
  'animations/text.ts',
  'animations/shader.ts'
];

const CORE_MODULES = new Set(MODULE_ORDER.filter((path) => !path.startsWith('animations/') && path !== 'core/shaders.ts'));

const TYPE_DECLARATION = /^(?:export\s+)?(?:declare\s+)?(?:interface|type)\s/;
const EXPORT_PREFIX = /^((?:\s*\/\/[^\n]*\n|\s*\/\*[\s\S]*?\*\/\s*|\s)*)export\s+/;

let library: Library | undefined;

function loadLibrary(): Library {
  if (library) return library;
  const paths = [...MODULE_ORDER, ...Object.keys(puaSources).filter((path) => !MODULE_ORDER.includes(path))];
  const modules = paths
    .filter((path) => puaSources[path] !== undefined)
    .map((path) => ({ path, blocks: splitBlocks(puaSources[path]) }));

  const declared = new Map<string, Block>();
  const animations = new Set<Block>();
  for (const mod of modules) {
    for (const block of mod.blocks) {
      if (mod.path.startsWith('animations/')) animations.add(block);
      if (block.kind === 'code' && block.name && !declared.has(block.name)) declared.set(block.name, block);
    }
  }

  const roots = modules.filter((mod) => CORE_MODULES.has(mod.path)).flatMap((mod) => mod.blocks.filter(isCode));
  library = { modules, declared, core: reach(roots, declared, (block) => !animations.has(block)) };
  return library;
}

function isCode(block: Block): boolean {
  return block.kind === 'code';
}

function reach(roots: Block[], declared: Map<string, Block>, follow: Follow): Set<Block> {
  const keep = new Set<Block>();
  const queue = [...roots];

  while (queue.length > 0) {
    const block = queue.pop() as Block;
    if (keep.has(block)) continue;
    keep.add(block);
    for (const name of references(block.text)) {
      const dependency = declared.get(name);
      if (dependency && !keep.has(dependency) && follow(dependency)) queue.push(dependency);
    }
  }
  return keep;
}

function join(mods: Module[], keep: Set<Block>, render: (block: Block) => string): string {
  return mods
    .map((mod) =>
      mod.blocks
        .filter((block) => keep.has(block))
        .map(render)
        .join('\n\n')
    )
    .join('\n\n');
}

export function buildCore(): string {
  const { modules, core } = loadLibrary();
  const used = modules.filter((mod) => mod.blocks.some((block) => core.has(block)));
  const body = join(used, core, (block) => block.text);

  return [externalImports(used, mentions(maskLiterals(body))), body].filter(Boolean).join('\n\n') + '\n';
}

export function buildStandalone(component: Component): string {
  const { modules, declared, core } = loadLibrary();
  const publicNames = new Set(component.exports);
  const roots = component.exports.map((name) => declared.get(name)).filter((block): block is Block => Boolean(block));
  const keep = reach(roots, declared, (block) => !core.has(block));

  const used = modules.filter((mod) => mod.blocks.some((block) => keep.has(block)));
  const body = join(used, keep, (block) => renderBlock(block, publicNames));
  const read = mentions(maskLiterals(body));

  const imports = [externalImports(used, read), coreImports(used, read, declared, core)].filter(Boolean).join('\n');
  return [imports, body].filter(Boolean).join('\n\n') + '\n';
}

function renderBlock(block: Block, publicNames: Set<string>): string {
  const body = stripLeadingComments(block.text);
  if ((block.name && publicNames.has(block.name)) || TYPE_DECLARATION.test(body)) return block.text;
  return block.text.replace(EXPORT_PREFIX, '$1');
}

function externalImports(mods: Module[], read: Set<string>): string {
  return importLines(mods, read, (block) => (block.external ? block.path : undefined)).join('\n');
}

function coreImports(mods: Module[], read: Set<string>, declared: Map<string, Block>, core: Set<Block>): string {
  const inCore = (name: string): boolean => {
    const block = declared.get(name);
    return block !== undefined && core.has(block);
  };
  const lines = importLines(mods, read, (block) => (block.external ? undefined : `./${CORE_FILE}`), inCore);
  return [...lines, `export { stop } from './${CORE_FILE}';`].join('\n');
}

function importLines(
  mods: Module[],
  read: Set<string>,
  target: (block: Block) => string | undefined,
  accept: (name: string) => boolean = () => true
): string[] {
  const byPath = new Map<string, { values: Set<string>; types: Set<string> }>();

  for (const mod of mods) {
    for (const block of mod.blocks) {
      const path = block.kind === 'import' && block.path ? target(block) : undefined;
      if (!path) continue;
      const entry = byPath.get(path) ?? { values: new Set<string>(), types: new Set<string>() };
      byPath.set(path, entry);
      for (const name of block.specifiers ?? []) {
        if (!accept(name) || !read.has(name)) continue;
        (block.typeOnly ? entry.types : entry.values).add(name);
      }
    }
  }

  const lines: string[] = [];
  for (const [path, entry] of byPath) {
    for (const name of entry.values) entry.types.delete(name);
    if (entry.values.size > 0) lines.push(`import { ${[...entry.values].sort().join(', ')} } from '${path}';`);
    if (entry.types.size > 0) lines.push(`import type { ${[...entry.types].sort().join(', ')} } from '${path}';`);
  }
  return lines;
}
