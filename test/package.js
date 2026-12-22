import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, copyFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const dir = mkdtempSync(join(tmpdir(), 'library-test-'))
const npm = (cwd, ...args) => execFileSync(process.execPath,
  [process.env.npm_execpath, ...args, '--ignore-scripts', '--offline'], {cwd, encoding:'utf8'})
try {
  const [pack] = JSON.parse(npm('.', 'pack', '--json', '--pack-destination', dir))
  const files = ['LICENSE','README.md','adapter.js','engine.js','index.d.ts','index.js','package.json','parser.js']
  assert.deepEqual(pack.files.map(f => f.path).sort(), files)
  npm(dir, 'install', '--prefix', dir, '--no-audit', '--no-fund', join(dir,pack.filename))
  const root = join(dir,'node_modules',pack.name)
  for (const file of files)
    assert.deepEqual(readFileSync(join(root,file)),readFileSync(file))
  const manifest = JSON.parse(readFileSync(join(root,'package.json')))
  assert.equal(manifest.private,true)
  assert.equal(manifest.license,'GPL-3.0-only')
  for (const key of ['dependencies','optionalDependencies','peerDependencies','bundledDependencies'])
    assert.equal(manifest[key],undefined)
  copyFileSync('examples/node.js', join(dir,'example.mjs'))
  execFileSync(process.execPath,['example.mjs'],{cwd:dir,stdio:'inherit'})
  const round = readFileSync('examples/round.js','utf8').replace('../index.js',pack.name)
  writeFileSync(join(dir,'round.mjs'),round+'\nif ((await example()).cost !== -36) throw Error("round")')
  execFileSync(process.execPath,[join(dir,'round.mjs')],{cwd:dir,stdio:'inherit'})
  copyFileSync('test/types.ts', join(dir,'types.mts'))
  execFileSync(process.execPath,[join(process.cwd(),'node_modules/typescript/bin/tsc'),
    '--strict','--noEmit','--module','nodenext','types.mts'],{cwd:dir,stdio:'inherit'})
  console.log(pack.filename,files,pack.integrity)
} finally {
  rmSync(dir,{recursive:true,force:true})
}
