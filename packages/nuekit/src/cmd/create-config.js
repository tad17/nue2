import { access, mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const YAML_STRING = value => JSON.stringify(String(value))

function splitLines(text) {
  return text.replace(/\r\n/g, '\n').split('\n')
}

function sectionRange(lines, name) {
  const start = lines.findIndex(line => line.trim() == `${name}:`)
  if (start == -1) return null

  let end = start + 1
  while (end < lines.length) {
    const line = lines[end]
    if (line.trim() && !line.startsWith(' ')) break
    end++
  }

  return { start, end }
}

function setSection(text, name, entries) {
  const lines = splitLines(text)
  const block = [`${name}:`, ...entries.map(line => `  ${line}`)]

  if (!text.trim()) return block.join('\n') + '\n'

  const range = sectionRange(lines, name)

  if (range) lines.splice(range.start, range.end - range.start, ...block)
  else return text.trimEnd() + '\n\n' + block.join('\n') + '\n'

  return lines.join('\n').replace(/\n+$/, '') + '\n'
}

function removeSection(text, name) {
  const lines = splitLines(text)
  const range = sectionRange(lines, name)
  if (!range) return text

  lines.splice(range.start, range.end - range.start)
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\n+$/, '') + '\n'
}

function setNested(text, section, key, value) {
  const lines = splitLines(text)
  let range = sectionRange(lines, section)

  if (!range) {
    return setSection(text, section, [`${key}: ${value}`])
  }

  const block = lines.slice(range.start + 1, range.end)
  while (block.length && !block[block.length - 1].trim()) block.pop()

  const keyRe = new RegExp(`^\\s+${key}\\s*:`)
  const index = block.findIndex(line => keyRe.test(line))

  if (index == -1) block.push(`  ${key}: ${value}`)
  else block[index] = `  ${key}: ${value}`

  lines.splice(range.start + 1, range.end - range.start - 1, ...block)
  return lines.join('\n').replace(/\n+$/, '') + '\n'
}

async function readSiteConfig(root) {
  try {
    return await Bun.file(join(root, 'site.yaml')).text()
  } catch {
    return ''
  }
}

async function addJsonServer(root) {
  const dir = join(root, 'server')
  const data = join(dir, 'data')

  await mkdir(data, { recursive: true })

  if (!await Bun.file(join(dir, 'index.js')).exists()) {
    await writeFile(join(dir, 'index.js'), `get('/api/items', async (c) => {
  const { items } = c.env
  return c.json(await items.getAll())
})

get('/api/items/:id', async (c) => {
  const { items } = c.env
  const item = await items.get(c.req.param('id'))
  return item ? c.json(item) : c.json({ error: 'Item not found' }, 404)
})
`)
  }

  if (!await Bun.file(join(data, 'items.json')).exists()) {
    await writeFile(join(data, 'items.json'), `[
  { "name": "First item", "status": "active" },
  { "name": "Second item", "status": "active" },
  { "name": "Third item", "status": "planned" }
]
`)
  }
}

async function initGit(root) {
  const proc = Bun.spawn(['git', 'init', '-q'], {
    cwd: root,
    stdout: 'ignore',
    stderr: 'pipe',
  })
  const code = await proc.exited
  if (code !== 0) {
    const error = await new Response(proc.stderr).text()
    throw new Error(`git init failed: ${error.trim()}`)
  }

  const ignore = join(root, '.gitignore')
  try {
    await access(ignore)
  } catch {
    await writeFile(ignore, 'node_modules\n.dist\n.nue\n')
  }
}

export async function configureProject(plan) {
  const root = resolve(plan.name)
  let config = await readSiteConfig(root)

  if (plan.title) {
    config = setNested(config, 'meta', 'title', YAML_STRING(plan.title))
  }

  if (typeof plan.transitions == 'boolean') {
    config = setNested(config, 'site', 'view_transitions', String(plan.transitions))
  }

  if (plan.design == 'inline') {
    config = setNested(config, 'design', 'inline_css', 'true')
  } else if (plan.design == 'layered') {
    config = setNested(config, 'design', 'inline_css', 'false')
    config = setNested(config, 'design', 'layers', '[ settings, elements, components ]')
  }

  if (plan.template == 'blog' || plan.template == 'full') {
    config = setNested(config, 'sitemap', 'enabled', String(plan.extras.includes('sitemap')))
    config = setNested(config, 'rss', 'enabled', String(plan.extras.includes('rss')))
    config = setNested(config, 'rss', 'collection', 'blog')
  }

  if (plan.data == 'json') {
    if (plan.template == 'minimal' || plan.template == 'blog') {
      await addJsonServer(root)
      config = setNested(config, 'server', 'dir', 'server')
      config = setNested(config, 'server', 'reload', 'true')
    } else {
      config = setNested(config, 'server', 'reload', 'true')
    }
  } else if (plan.data == 'proxy') {
    config = setSection(config, 'server', [
      `url: ${YAML_STRING(plan.proxyUrl)}`,
      `routes: [ ${plan.proxyRoutes.join(', ')} ]`,
    ])
  } else if (plan.data == 'none' && plan.template == 'spa') {
    config = removeSection(config, 'server')
  }

  await writeFile(join(root, 'site.yaml'), config)

  if (plan.extras.includes('git')) {
    await initGit(root)
  }
}
