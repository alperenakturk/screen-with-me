import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/** What `wear` changes in its place, and where it comes from. */
const CHANGES: Record<string, RegExp> = { color: /theme\.ts$/, boards: /theme\.ts$/, font: /theme\.ts$/, names: /theme\.ts$/, torch: /theme\.ts$/, beam: /theme\.ts$/, house: /theme\.ts$/, party: /theme\.ts$/, board: /look\.ts$/ };
const SRC = fileURLToPath(new URL('../', import.meta.url));
const files = (readdirSync(SRC, { recursive: true }) as string[]).map((f) => f.replaceAll('\\', '/')).filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f));

describe('a look is changed while the app runs', () => {
  const kept: string[] = [];
  const asleep: string[] = [];
  const moving: string[] = [];
  for (const file of files) {
    const source = ts.createSourceFile(file, readFileSync(SRC + file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const worn = new Set<string>();
    for (const one of source.statements) {
      if (!ts.isImportDeclaration(one) || !one.importClause?.namedBindings || !ts.isNamedImports(one.importClause.namedBindings)) continue;
      const from = (one.moduleSpecifier as ts.StringLiteral).text;
      for (const part of one.importClause.namedBindings.elements) if (Object.hasOwn(CHANGES, part.name.text) && CHANGES[part.name.text]!.test(from) && !part.propertyName) worn.add(part.name.text);
    }
    if (!worn.size) continue;
    const at = (node: ts.Node) => `${file}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;
    const visit = (node: ts.Node, inside: boolean, worklet: boolean): void => {
      if (ts.isIdentifier(node) && worn.has(node.text) && !ts.isImportSpecifier(node.parent) && !(ts.isPropertyAccessExpression(node.parent) && node.parent.name === node) && !(ts.isPropertyAssignment(node.parent) && node.parent.name === node)) {
        if (!inside) kept.push(`${at(node)} ${node.text}`);
        if (worklet) moving.push(`${at(node)} ${node.text}`);
      }
      const call = ts.isCallExpression(node) ? node.expression.getText() : '';
      if (call === 'memo' && !/\buseWorn\(\)/.test(node.getText()) && new RegExp(`\\b(${[...worn].join('|')}|styles)\\.`).test(node.getText())) asleep.push(at(node));
      node.forEachChild((child) => visit(child, inside || ts.isFunctionLike(node), worklet || /^use(AnimatedStyle|AnimatedProps|DerivedValue)$/.test(call)));
    };
    visit(source, false, false);
  }

  it('so nobody keeps a colour or a font from the start of the app (`sheet`, not StyleSheet.create)', () => expect(kept).toEqual([]));
  it('so a part that draws only when its own things change listens (`useWorn`)', () => expect(asleep).toEqual([]));
  it('so no colour is copied into a movement', () => expect(moving).toEqual([]));
  it('so nothing on a ticket takes a colour of the look: its paper is gold in all of them', () => {
    const paper = ['ui/evening-back.tsx', 'ui/evening-paper.tsx', 'ui/evening-stub.tsx', 'ui/slip.tsx', 'ui/ticket.tsx'];
    expect(paper.filter((f) => !files.includes(f))).toEqual([]);
    expect(paper.filter((f) => /\bcolor\.\w/.test(readFileSync(SRC + f, 'utf8')))).toEqual([]);
  });
  it('and every screen listens', () => {
    const screens = files.filter((f) => /^app\/[a-z]+\.tsx$/.test(f) && !/^app\/dev\.tsx$/.test(f));
    expect(screens.length).toBeGreaterThan(9);
    expect(screens.filter((f) => !/\buseWorn\(\)/.test(readFileSync(SRC + f, 'utf8')))).toEqual([]);
  });
});
