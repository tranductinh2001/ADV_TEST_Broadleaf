import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_ROOT = __dirname;

function collectJsFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      results.push(full);
    }
  }
  return results.sort();
}

function analyzeFiles(filePaths) {
  let totalLines = 0;
  let codeLines = 0;
  let branchCount = 0;
  const files = [];

  for (const fp of filePaths) {
    const content = fs.readFileSync(fp, 'utf8');
    const lines = content.split(/\r?\n/);
    const nonEmpty = lines.filter((l) => {
      const t = l.trim();
      return t.length > 0 && !t.startsWith('//') && !t.startsWith('/*') && !t.startsWith('*');
    });
    const branches = (content.match(/\b(if|else\s+if|switch|case)\b/g) || []).length;
    totalLines += lines.length;
    codeLines += nonEmpty.length;
    branchCount += branches;
    files.push({
      path: path.relative(SRC_ROOT, fp).replaceAll('\\', '/'),
      totalLines: lines.length,
      codeLines: nonEmpty.length,
      branches,
      content,
    });
  }

  return { fileCount: files.length, totalLines, codeLines, branchCount, files };
}

export function getRealCodeMetrics() {
  const withoutFiles = collectJsFiles(path.join(SRC_ROOT, 'without-pattern'));
  const withFiles = collectJsFiles(path.join(SRC_ROOT, 'with-pattern'));

  const withoutStats = analyzeFiles(withoutFiles);
  const withStats = analyzeFiles(withFiles);

  return {
    withoutPattern: {
      fileCount: withoutStats.fileCount,
      totalLines: withoutStats.totalLines,
      codeLines: withoutStats.codeLines,
      branchCount: withoutStats.branchCount,
      files: withoutStats.files.map(({ content: _c, ...meta }) => meta),
    },
    withPattern: {
      fileCount: withStats.fileCount,
      totalLines: withStats.totalLines,
      codeLines: withStats.codeLines,
      branchCount: withStats.branchCount,
      files: withStats.files.map(({ content: _c, ...meta }) => meta),
    },
  };
}

export function getSourceComparisonPayload() {
  const withoutFiles = collectJsFiles(path.join(SRC_ROOT, 'without-pattern'));
  const withFiles = collectJsFiles(path.join(SRC_ROOT, 'with-pattern'));
  const cfgPath = path.join(SRC_ROOT, 'with-pattern/config/broadleaf-beans.json');
  const withList = analyzeFiles(withFiles).files;
  if (fs.existsSync(cfgPath)) {
    const content = fs.readFileSync(cfgPath, 'utf8');
    withList.unshift({
      path: 'with-pattern/config/broadleaf-beans.json',
      totalLines: content.split(/\r?\n/).length,
      codeLines: content.split(/\r?\n/).filter((l) => l.trim()).length,
      branches: 0,
      content,
    });
  }
  return {
    withoutPattern: analyzeFiles(withoutFiles).files,
    withPattern: withList,
  };
}
