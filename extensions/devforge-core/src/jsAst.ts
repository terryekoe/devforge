import * as ts from 'typescript';

const comparisonOperatorTokens = new Set<ts.SyntaxKind>([
  ts.SyntaxKind.EqualsEqualsToken,
  ts.SyntaxKind.EqualsEqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsToken,
  ts.SyntaxKind.ExclamationEqualsEqualsToken,
  ts.SyntaxKind.LessThanToken,
  ts.SyntaxKind.LessThanEqualsToken,
  ts.SyntaxKind.GreaterThanToken,
  ts.SyntaxKind.GreaterThanEqualsToken
]);

const arithmeticOperatorTokens = new Set<ts.SyntaxKind>([
  ts.SyntaxKind.PlusToken,
  ts.SyntaxKind.MinusToken,
  ts.SyntaxKind.AsteriskToken,
  ts.SyntaxKind.SlashToken,
  ts.SyntaxKind.PercentToken
]);

const logicalOperatorTokens = new Set<ts.SyntaxKind>([
  ts.SyntaxKind.AmpersandAmpersandToken,
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.QuestionQuestionToken
]);

const fileCallNames = new Set([
  'readFile',
  'readFileSync',
  'writeFile',
  'writeFileSync',
  'createReadStream',
  'createWriteStream',
  'open',
  'openSync'
]);

const databaseModuleNames = new Set([
  'sqlite3',
  'better-sqlite3',
  'pg',
  'pg-promise',
  'mysql',
  'mysql2',
  'mongoose',
  'mongodb',
  'typeorm',
  'sequelize',
  'knex',
  'redis',
  'ioredis',
  'drizzle-orm',
  '@prisma/client'
]);

function isDatabaseModuleSpecifier(value: string): boolean {
  if (!value) {
    return false;
  }
  if (databaseModuleNames.has(value)) {
    return true;
  }
  for (const prefix of ['drizzle-orm/', 'pg/', 'sequelize/', 'typeorm/', '@prisma/']) {
    if (value.startsWith(prefix)) {
      return true;
    }
  }
  return false;
}

const sqlKeywordPattern = /\b(SELECT|INSERT|UPDATE|DELETE|CREATE\s+TABLE|ALTER\s+TABLE|DROP\s+TABLE|PRAGMA)\b/i;

function stringLooksLikeSql(value: string): boolean {
  return sqlKeywordPattern.test(value);
}

const sqlMethodNames = new Set(['execute', 'executemany', 'query', 'prepare', 'run', 'exec']);

/**
 * Walks a JavaScript or TypeScript AST and returns the set of DevForge
 * concept IDs present in the source, or `undefined` if the TypeScript
 * compiler could not be loaded. A partial AST from invalid code is still
 * used; we only bail out on a hard require/parse failure so callers can
 * fall back to the local line scanners.
 */
export function detectJavaScriptConceptIds(text: string, languageId: string): Set<string> | undefined {
  try {
    const scriptKind = languageId === 'typescript' ? ts.ScriptKind.TS : ts.ScriptKind.JS;
    const sourceFile = ts.createSourceFile('devforge-buffer', text, ts.ScriptTarget.Latest, /* setParentNodes */ true, scriptKind);
    const concepts = new Set<string>();
    visit(sourceFile, concepts);

    if (hasAnyComment(text, scriptKind)) {
      concepts.add('comments');
    }

    for (const extra of supplementaryJavaScriptConcepts(text)) {
      concepts.add(extra);
    }

    return concepts;
  } catch {
    return undefined;
  }
}

function visit(node: ts.Node, concepts: Set<string>): void {
  switch (node.kind) {
    case ts.SyntaxKind.VariableDeclaration: {
      concepts.add('variables');
      const declaration = node as ts.VariableDeclaration;
      if (declaration.type) {
        concepts.add('data-types');
      }
      if (declaration.parent && ts.isVariableDeclarationList(declaration.parent)) {
        const insideFunction = isInsideFunction(declaration);
        if (insideFunction) {
          concepts.add('scope');
        }
      }
      break;
    }
    case ts.SyntaxKind.FunctionDeclaration:
    case ts.SyntaxKind.FunctionExpression:
    case ts.SyntaxKind.ArrowFunction:
    case ts.SyntaxKind.MethodDeclaration:
    case ts.SyntaxKind.Constructor: {
      concepts.add('functions');
      const fn = node as ts.SignatureDeclaration;
      if (fn.parameters && fn.parameters.length > 0) {
        concepts.add('parameters');
      }
      if (hasAsyncModifier(node)) {
        concepts.add('async-await');
      }
      if (ts.isFunctionDeclaration(node) && node.name && /^test_/.test(node.name.text)) {
        concepts.add('tests');
      }
      break;
    }
    case ts.SyntaxKind.ClassDeclaration:
    case ts.SyntaxKind.ClassExpression:
      concepts.add('classes');
      break;
    case ts.SyntaxKind.IfStatement:
      concepts.add('conditionals');
      break;
    case ts.SyntaxKind.ForStatement:
    case ts.SyntaxKind.ForInStatement:
    case ts.SyntaxKind.ForOfStatement:
    case ts.SyntaxKind.WhileStatement:
    case ts.SyntaxKind.DoStatement:
      concepts.add('loops');
      break;
    case ts.SyntaxKind.ReturnStatement: {
      const returnStatement = node as ts.ReturnStatement;
      if (returnStatement.expression) {
        concepts.add('return-values');
      }
      break;
    }
    case ts.SyntaxKind.TryStatement:
      concepts.add('error-handling');
      break;
    case ts.SyntaxKind.StringLiteral:
    case ts.SyntaxKind.NoSubstitutionTemplateLiteral:
      concepts.add('strings');
      concepts.add('data-types');
      break;
    case ts.SyntaxKind.TemplateExpression:
      concepts.add('strings');
      concepts.add('data-types');
      concepts.add('string-formatting');
      break;
    case ts.SyntaxKind.NumericLiteral:
      concepts.add('data-types');
      break;
    case ts.SyntaxKind.TrueKeyword:
    case ts.SyntaxKind.FalseKeyword:
      concepts.add('booleans');
      concepts.add('data-types');
      break;
    case ts.SyntaxKind.ArrayLiteralExpression:
      concepts.add('arrays-and-lists');
      break;
    case ts.SyntaxKind.ObjectLiteralExpression:
      concepts.add('objects-and-dictionaries');
      break;
    case ts.SyntaxKind.ImportDeclaration: {
      concepts.add('imports');
      concepts.add('modules');
      const importDeclaration = node as ts.ImportDeclaration;
      if (ts.isStringLiteral(importDeclaration.moduleSpecifier)) {
        if (isDatabaseModuleSpecifier(importDeclaration.moduleSpecifier.text)) {
          concepts.add('databases');
        }
      }
      break;
    }
    case ts.SyntaxKind.ImportEqualsDeclaration:
      concepts.add('imports');
      concepts.add('modules');
      break;
    case ts.SyntaxKind.ExportDeclaration:
    case ts.SyntaxKind.ExportAssignment:
      concepts.add('modules');
      break;
    case ts.SyntaxKind.BinaryExpression: {
      const binary = node as ts.BinaryExpression;
      if (comparisonOperatorTokens.has(binary.operatorToken.kind)) {
        concepts.add('comparison-operators');
        concepts.add('booleans');
      }
      if (arithmeticOperatorTokens.has(binary.operatorToken.kind)) {
        concepts.add('expressions');
      }
      if (logicalOperatorTokens.has(binary.operatorToken.kind)) {
        concepts.add('logical-operators');
        concepts.add('booleans');
      }
      break;
    }
    case ts.SyntaxKind.PrefixUnaryExpression: {
      const unary = node as ts.PrefixUnaryExpression;
      if (unary.operator === ts.SyntaxKind.ExclamationToken) {
        concepts.add('logical-operators');
        concepts.add('booleans');
      }
      break;
    }
    case ts.SyntaxKind.NullKeyword:
      concepts.add('null-values');
      break;
    case ts.SyntaxKind.Identifier: {
      if ((node as ts.Identifier).text === 'undefined') {
        concepts.add('null-values');
      }
      break;
    }
    case ts.SyntaxKind.AwaitExpression:
      concepts.add('async-await');
      break;
    case ts.SyntaxKind.TypeOfExpression:
      concepts.add('data-types');
      break;
    case ts.SyntaxKind.RegularExpressionLiteral:
      concepts.add('regular-expressions');
      break;
    case ts.SyntaxKind.NewExpression: {
      const newExpression = node as ts.NewExpression;
      if (ts.isIdentifier(newExpression.expression) && newExpression.expression.text === 'RegExp') {
        concepts.add('regular-expressions');
      }
      break;
    }
    case ts.SyntaxKind.TaggedTemplateExpression: {
      const tagged = node as ts.TaggedTemplateExpression;
      if (ts.isIdentifier(tagged.tag) && tagged.tag.text === 'sql') {
        concepts.add('databases');
      }
      break;
    }
    case ts.SyntaxKind.CallExpression: {
      visitCallExpression(node as ts.CallExpression, concepts);
      break;
    }
    case ts.SyntaxKind.PropertyAccessExpression: {
      visitPropertyAccess(node as ts.PropertyAccessExpression, concepts);
      break;
    }
  }

  node.forEachChild((child) => visit(child, concepts));
}

function visitCallExpression(call: ts.CallExpression, concepts: Set<string>): void {
  const expression = call.expression;

  if (expression.kind === ts.SyntaxKind.ImportKeyword) {
    const firstArgument = call.arguments[0];
    if (firstArgument && ts.isStringLiteral(firstArgument) && isDatabaseModuleSpecifier(firstArgument.text)) {
      concepts.add('databases');
    }
  }

  if (ts.isIdentifier(expression)) {
    if (expression.text === 'require') {
      concepts.add('imports');
      concepts.add('modules');
      const firstArgument = call.arguments[0];
      if (firstArgument && ts.isStringLiteral(firstArgument) && isDatabaseModuleSpecifier(firstArgument.text)) {
        concepts.add('databases');
      }
    }
    if (expression.text === 'test' || expression.text === 'it') {
      concepts.add('tests');
    }
    if (expression.text === 'prompt') {
      concepts.add('input');
    }
  }

  if (ts.isPropertyAccessExpression(expression)) {
    const methodName = expression.name.text;

    if (methodName === 'log' && ts.isIdentifier(expression.expression) && expression.expression.text === 'console') {
      concepts.add('print-output');
      concepts.add('debugging');
    }

    if (methodName === 'push') {
      concepts.add('arrays-and-lists');
    }

    if (fileCallNames.has(methodName)) {
      concepts.add('files');
    }

    if (sqlMethodNames.has(methodName)) {
      const first = call.arguments[0];
      if (first && ts.isStringLiteral(first) && stringLooksLikeSql(first.text)) {
        concepts.add('databases');
      }
      if (first && ts.isNoSubstitutionTemplateLiteral(first) && stringLooksLikeSql(first.text)) {
        concepts.add('databases');
      }
    }
  }
}

function visitPropertyAccess(access: ts.PropertyAccessExpression, concepts: Set<string>): void {
  if (!ts.isIdentifier(access.expression)) {
    return;
  }

  if (access.expression.text === 'process') {
    if (access.name.text === 'env') {
      concepts.add('environment-variables');
    }
    if (access.name.text === 'argv') {
      concepts.add('input');
      concepts.add('terminal');
    }
  }
}

function hasAsyncModifier(node: ts.Node): boolean {
  const modifiers = (node as { modifiers?: readonly ts.ModifierLike[] }).modifiers;
  if (!modifiers) {
    return false;
  }

  return modifiers.some((modifier) => modifier.kind === ts.SyntaxKind.AsyncKeyword);
}

function isInsideFunction(node: ts.Node): boolean {
  let current: ts.Node | undefined = node.parent;
  while (current) {
    if (
      ts.isFunctionDeclaration(current) ||
      ts.isFunctionExpression(current) ||
      ts.isArrowFunction(current) ||
      ts.isMethodDeclaration(current) ||
      ts.isConstructorDeclaration(current) ||
      ts.isGetAccessorDeclaration(current) ||
      ts.isSetAccessorDeclaration(current)
    ) {
      return true;
    }
    current = current.parent;
  }

  return false;
}

function hasAnyComment(text: string, scriptKind: ts.ScriptKind): boolean {
  const languageVariant = scriptKind === ts.ScriptKind.TS ? ts.LanguageVariant.Standard : ts.LanguageVariant.Standard;
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, /* skipTrivia */ false, languageVariant);
  scanner.setText(text);
  let token = scanner.scan();
  while (token !== ts.SyntaxKind.EndOfFileToken) {
    if (token === ts.SyntaxKind.SingleLineCommentTrivia || token === ts.SyntaxKind.MultiLineCommentTrivia) {
      return true;
    }
    token = scanner.scan();
  }
  return false;
}

function supplementaryJavaScriptConcepts(text: string): Set<string> {
  const extras = new Set<string>();
  if (/\b(package\.json|node_modules|requirements\.txt|pyproject\.toml|\bnpm\b|\bpip\b)/.test(text)) {
    extras.add('packages');
  }
  if (/^#!\/usr\/bin\/env/m.test(text)) {
    extras.add('terminal');
  }
  return extras;
}
