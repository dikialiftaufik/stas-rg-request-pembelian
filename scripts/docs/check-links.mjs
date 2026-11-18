import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const docsRoot = path.join(root, 'docs');

async function markdownFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const location = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (location === path.join(docsRoot, 'archive')) continue;
      files.push(...(await markdownFiles(location)));
    } else if (entry.name.endsWith('.md')) {
      files.push(location);
    }
  }
  return files;
}

function withoutCodeBlocks(markdown) {
  return markdown.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\s*$/gm, (block) =>
    block.replace(/[^\n]/g, ' '),
  );
}

// GitHub-style heading fragments for the plain Markdown used by this repository.
function headingIds(markdown) {
  const used = new Map();
  const ids = new Set();
  for (const heading of withoutCodeBlocks(markdown).matchAll(/^#{1,6}\s+(.+?)\s*#*$/gm)) {
    const slug = heading[1]
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/<[^>]*>/g, '')
      .toLowerCase()
      .replace(/[^\p{Letter}\p{Number}\p{Mark}_\-\s]/gu, '')
      .replace(/\s/g, '-');
    const occurrence = used.get(slug) ?? 0;
    used.set(slug, occurrence + 1);
    ids.add(occurrence ? `${slug}-${occurrence}` : slug);
  }
  return ids;
}

const files = [
  path.join(root, 'README.md'),
  path.join(root, 'apps/web/README.md'),
  path.join(root, 'apps/api/README.md'),
  path.join(root, 'packages/README.md'),
  path.join(docsRoot, 'archive/README.md'),
  ...(await markdownFiles(docsRoot)),
];
const failures = [];
let checked = 0;
for (const file of files) {
  const source = withoutCodeBlocks(await readFile(file, 'utf8'));
  const links = /!?\[[^\]\n]*\]\((?:<([^>\n]+)>|([^\s)]+))(?:\s+"[^"\n]*")?\)/g;
  for (const match of source.matchAll(links)) {
    const href = match[1] ?? match[2];
    if (/^[a-z][a-z\d+.-]*:|^\/\//i.test(href)) continue;
    checked++;
    const [destination, fragment] = href.split('#', 2);
    const target = destination
      ? path.resolve(path.dirname(file), decodeURIComponent(destination))
      : file;
    let issue;
    const relative = path.relative(root, target);
    if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
      issue = 'target is outside the repository';
    } else {
      try {
        const info = await stat(target);
        if (fragment && info.isFile() && target.endsWith('.md')) {
          const ids = headingIds(await readFile(target, 'utf8'));
          if (!ids.has(decodeURIComponent(fragment))) issue = 'heading fragment is missing';
        }
      } catch (error) {
        if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
        issue = 'target is missing';
      }
    }
    if (issue) {
      const line = source.slice(0, match.index).split('\n').length;
      failures.push(`${path.relative(root, file)}:${line}: ${href} (${issue})`);
    }
  }
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Checked ${checked} local links in ${files.length} Markdown files.`);
}
