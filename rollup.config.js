import sass from 'rollup-plugin-sass'
import typescript from 'rollup-plugin-typescript2'
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const license = readFileSync(new URL('./LICENSE', import.meta.url), 'utf8').trim()
const sassLicense = readFileSync(new URL('./node_modules/rollup-plugin-sass/LICENSE', import.meta.url), 'utf8').trim()
// Retain the CSS insertion helper's MIT notice in the generated JavaScript.
const sassLicenseNotice = `/*! rollup-plugin-sass: CSS insertion helper\n${sassLicense}\n*/`

// Both entry points need self-contained declarations in each module format.
function declarations(entry, source) {
  return {
    name: 'txtrvl-declarations',
    generateBundle(_, bundle) {
      // The TypeScript plugin emits the entire project for each entry.
      const options = bundle['options.d.ts'].source.replace(/^export /gm, '')
      const types = bundle[source].source
        .replace(/^import ".*\.scss";\r?\n/m, '')
        .replace(/^import type .* from ".*\/options";/m, options.trimEnd())
        .replace(/^(export type .*?) from ".*\/options";/m, '$1;')
        .replace('export default Txtrvl;', 'export { Txtrvl };')
      delete bundle[entry === 'index' ? 'vanilla.d.ts' : 'index.d.ts']
      bundle[`${entry}.d.ts`].source = types
      this.emitFile({ type: 'asset', fileName: `${entry}.d.cts`, source: types })
    }
  }
}

const sharedOutput = { exports: 'named', footer: sassLicenseNotice, sourcemap: true }
const reactOutput = { ...sharedOutput, banner: '"use client";', strict: false }

const react = {
  input: 'src/index.tsx',
  onwarn(warning, warn) {
    // The output banner deliberately preserves this directive in both bundles.
    if (warning.code === 'MODULE_LEVEL_DIRECTIVE' && warning.message.includes('use client')) return
    warn(warning)
  },
  output: [
    { ...reactOutput, file: pkg.main, format: 'cjs' },
    { ...reactOutput, file: pkg.module, format: 'esm' }
  ],
  plugins: [
    sass({ insert: true, output: 'dist/styles.css', outputStyle: 'compressed' }),
    typescript(),
    declarations('index', 'Txtrvl/Txtrvl.d.ts'),
    {
      name: 'txtrvl-legacy-entry',
      writeBundle() {
        // Preserve the previous explicit dist/index.js entry as an ESM alias.
        writeFileSync('dist/index.js', '"use client";\nexport { Txtrvl } from "./index.esm.js";\n')
        if (existsSync('dist/index.js.map')) unlinkSync('dist/index.js.map')
      }
    }
  ],
  external: ['react', 'react-dom']
}

const vanilla = {
  input: 'src/vanilla.ts',
  output: [
    { ...sharedOutput, file: 'dist/vanilla.cjs', format: 'cjs' },
    { ...sharedOutput, file: 'dist/vanilla.esm.js', format: 'esm' },
    // The browser download travels on its own, without the package's LICENSE or source map.
    { ...sharedOutput, file: 'dist/vanilla.js', format: 'iife', name: 'Txtrvl',
      banner: `/*! Txtrvl\n${license}\n*/`, sourcemap: 'hidden' }
  ],
  plugins: [
    sass({ insert: true, outputStyle: 'compressed' }),
    typescript(),
    declarations('vanilla', 'vanilla.d.ts')
  ]
}

export default [react, vanilla]
