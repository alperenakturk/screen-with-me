import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { expect, it } from 'vitest';

const HOOK = /^use[A-Z]/;

/** What a screen asks React for must come before the first way out of it: after one, the app falls down the moment that way is taken or no longer taken. */
function lateHooks(file: string, code: string): string[] {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const late: string[] = [];
  const isFunction = (node: ts.Node): node is ts.FunctionLikeDeclaration => ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) || ts.isArrowFunction(node) || ts.isMethodDeclaration(node);
  const walk = (body: ts.Node) => {
    let left = false;
    const inside = (node: ts.Node) => {
      if (isFunction(node)) { if (node.body) walk(node.body); return; }
      const called = ts.isCallExpression(node) ? (ts.isPropertyAccessExpression(node.expression) ? node.expression.name.text : ts.isIdentifier(node.expression) ? node.expression.text : '') : '';
      if (left && HOOK.test(called)) late.push(`${file}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1} ${called}`);
      ts.forEachChild(node, inside);
      if (ts.isReturnStatement(node)) left = true;
    };
    ts.forEachChild(body, inside);
  };
  walk(source);
  return late;
}

it('no hook after a way out', () => {
  expect(lateHooks('a.tsx', 'function A() { const [a] = useState(0); if (a) return null; const b = useMemo(() => 1, []); return b; }')).toEqual(['a.tsx:1 useMemo']);
  expect(lateHooks('a.tsx', 'function A() { const pick = () => { return 1; }; const b = useMemo(() => { return 1; }, []); if (b) return null; return pick(); }')).toEqual([]);
  const root = fileURLToPath(new URL('./', import.meta.url));
  const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !/\.test\.ts$/.test(f));
  expect(files.flatMap((f) => lateHooks(f.replaceAll('\\', '/'), readFileSync(root + f, 'utf8')))).toEqual([]);
// It reads every file of the app, which takes a slow computer some seconds.
}, 60_000);
