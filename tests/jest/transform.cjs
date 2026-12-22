const ts = require('typescript')

// Use the same TypeScript compiler as the application. Type checking is separate.
module.exports = {
  process(source, fileName) {
    source = source.replaceAll('require.context(', 'require("<context>")(__dirname, ')
    const { outputText } = ts.transpileModule(source, {
      fileName,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.React, esModuleInterop: true, inlineSourceMap: true, inlineSources: true,
      },
    })
    return { code: outputText }
  },
}
