import ts from 'typescript';

const cfg = ts.readConfigFile('tsconfig.json', ts.sys.readFile).config;
const parsed = ts.parseJsonConfigFileContent(cfg, ts.sys, '.');
const origRead = ts.sys.readFile;
const host = ts.createCompilerHost(parsed.options);

host.getSourceFile = (fileName, languageVersion) => {
  let text = origRead(fileName);
  if (text === undefined) return undefined;
  if (fileName.endsWith('src/v5-app.ts')) {
    text = text.replace(/^\/\/\s*@ts-nocheck[^\n]*\n/, '');
  }
  return ts.createSourceFile(fileName, text, languageVersion);
};

const prog = ts.createProgram(parsed.fileNames, parsed.options, host);
const diags = ts
  .getPreEmitDiagnostics(prog)
  .filter((d) => d.file && d.file.fileName.endsWith('src/v5-app.ts') && d.code === 2304);

if (diags.length > 0) {
  console.error(`❌ Found ${diags.length} undefined symbol(s) (TS2304) in src/v5-app.ts:`);
  for (const d of diags) {
    const pos = d.file.getLineAndCharacterOfPosition(d.start);
    console.error(`  L${pos.line + 1}:${pos.character + 1} ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`);
  }
  process.exit(1);
}

console.log('✅ v5-app.ts symbol check passed (0 TS2304 undefined identifiers).');
