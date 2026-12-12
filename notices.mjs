import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
const copyright = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  'framer-motion',
  'motion-dom',
  'motion-utils',
  'tailwindcss',
  '@fontsource-variable/noto-sans-georgian',
  '@fontsource-variable/noto-serif-georgian',
]
  .map((name) => {
    const dir = 'node_modules/' + name + '/'
    const file = readdirSync(dir).find((f) => /^license(\.md|\.txt)?$/i.test(f))
    if (!file) throw new Error('Missing license for ' + name)
    return name + '\n' + readFileSync(dir + file, 'utf8')
  })
  .join('\n\n')
const file = 'dist/index.html'
writeFileSync(
  file,
  readFileSync(file, 'utf8').replace(
    '</body>',
    () =>
      '<script type="text/plain" id="licenses">' +
      copyright.replaceAll('</script', '<\\/script') +
      '</script></body>',
  ),
)
