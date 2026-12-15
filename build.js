import {cp, mkdir, readFile, rm, writeFile} from 'node:fs/promises'

// Resolve paths from this file so the build also works outside the project cwd.
const root = new URL('./', import.meta.url)
const output = new URL('./dist/', root)
await rm(output, {recursive: true, force: true})
await mkdir(output, {recursive: true})

const copy = async (source, destination = source) => {
  const target = new URL(destination, output)
  await mkdir(new URL('./', target), {recursive: true})
  await cp(new URL(source, root), target, {recursive: true})
}

for (const name of ['main', 'combat', 'audio', 'cloth', 'knight', 'world', 'view']) {
  await copy(name + '.js')
}
await copy('assets')

// node_modules is an installation directory, not a public deployment directory.
// Publish only the libraries used by the browser under vendor instead.
await copy('node_modules/three/build', 'vendor/three/build')
for (const file of ['loaders/GLTFLoader.js', 'utils/BufferGeometryUtils.js', 'utils/SkeletonUtils.js']) {
  await copy('node_modules/three/examples/jsm/' + file, 'vendor/three/examples/jsm/' + file)
}
await copy('node_modules/three/LICENSE', 'vendor/three/LICENSE')
for (const font of ['cinzel', 'eb-garamond']) {
  const directory = '@fontsource/' + font
  await copy('node_modules/' + directory + '/files/' + font + '-latin-400-normal.woff2',
    'vendor/' + directory + '/files/' + font + '-latin-400-normal.woff2')
  await copy('node_modules/' + directory + '/LICENSE', 'vendor/' + directory + '/LICENSE')
}

for (const file of ['index.html', 'style.css']) {
  const source = await readFile(new URL(file, root), 'utf8')
  await writeFile(new URL(file, output), source.replaceAll('node_modules/', 'vendor/'))
}
console.log('Built static game in dist/')
