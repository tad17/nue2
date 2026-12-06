import { access, cp, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { dirname, join, parse, resolve } from 'node:path'
import { tmpdir } from 'node:os'

export const NAMES = 'blog full minimal spa'.split(' ')
export const TEMPLATE_ALIASES = { mpa: 'blog' }
export const REMOTE_TEMPLATES = 'https://github.com/tad17/nue2/raw/master/packages/templates'

// When running from a checkout or `bun link`, use the fork's local zips.
export async function getDefaultTemplateDir() {
  const dir = join(import.meta.dir, '../../../templates')
  try {
    await access(dir)
    return dir
  } catch {
    return null
  }
}

export function normalizeTemplate(name) {
  return TEMPLATE_ALIASES[name] || name
}

async function pathExists(path) {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

export function validateProject(name) {
  if (typeof name != 'string' || !name.trim()) {
    throw new Error('Missing project name')
  }

  const trimmed = name.trim()
  const target = resolve(trimmed)

  if (trimmed == '.' || trimmed == '..' || target == resolve('.') || parse(target).root == target) {
    throw new Error('Project name must be a new directory, not "." or a filesystem root')
  }

  return trimmed
}

// Resolve the two supported forms:
//   nue3 create <template> <project-name>
//   nue3 create <project-name> --spa|--mpa|--template <name>
export function resolveCreate(input, opts = {}) {
  const { template, spa, mpa, name } = opts
  const selectors = [template, spa, mpa].filter(Boolean)

  if (selectors.length > 1) {
    throw new Error('Choose only one of --spa, --mpa, or --template')
  }

  let project, chosen

  if (selectors.length == 1) {
    if (name) {
      throw new Error('Pass the project name once: nue3 create <project-name> --spa')
    }
    if (!input) {
      throw new Error('Missing project name: nue3 create <project-name> --spa')
    }
    if (template && NAMES.includes(input)) {
      throw new Error('Template is specified twice')
    }
    project = input
    chosen = template || (spa ? 'spa' : 'blog')
  } else {
    if (!input) {
      throw new Error(`Missing template or project name. Templates: ${NAMES.join(', ')}`)
    }
    if (!NAMES.includes(input)) {
      throw new Error(`Unknown template "${input}". Use --spa, --mpa, or --template <name>`)
    }
    chosen = input
    project = name || input
  }

  const resolved = normalizeTemplate(chosen)
  if (!NAMES.includes(resolved)) {
    throw new Error(`Unknown template "${chosen}". Choose one: ${NAMES.join(', ')}`)
  }

  return {
    template: resolved,
    name: validateProject(project),
    dir: opts.dir,
    baseurl: opts.baseurl,
    force: opts.force,
  }
}

export async function create(input, opts = {}) {
  let job

  try {
    job = resolveCreate(input, opts)
  } catch (error) {
    console.error(error.message)
    return false
  }

  const { template, name, dir, baseurl, force } = job

  if (await pathExists(name) && !force) {
    console.error(`${name} already exists. Use --force to overwrite.`)
    return false
  }

  try {
    // load zip from local or remote
    const localDir = dir || await getDefaultTemplateDir()
    const zip = localDir ? await getLocalZip(template, localDir) : await fetchZip(template, baseurl)
    await unzip(template, zip, { name, force })

    // success message
    console.log(`\n"${name}" directory created. Your next steps:`)
    console.log(`   cd ${name}`)
    console.log(`   nue3\n`)

    return true

  } catch (error) {
    console.error(error.message)
    return false
  }
}


export async function getLocalZip(name, dir) {
  const path = join(dir, `${name}.zip`)
  if (!await Bun.file(path).exists()) throw new Error(`${path} not found`)
  console.log(`Using local template: ${path}`)
  return Bun.file(path)
}

// download from github
//
export async function fetchZip(name, baseurl = REMOTE_TEMPLATES) {
  const url = `${baseurl}/${name}.zip`
  const resp = await fetch(url)
  if (resp.status != 200) throw new Error(`${url} not found`)
  console.log(`Downloading ${name} template...`)
  return resp
}


// unzip the archive into a temp directory, then copy the template folder to
// the requested project name. This keeps the zip's top-level folder intact
// while allowing arbitrary project names and paths.
export async function unzip(template, zip, { name = template, force = false } = {}) {
  const target = resolve(name)

  if (await pathExists(target)) {
    if (!force) throw new Error(`${name} already exists`)
    await rm(target, { recursive: true, force: true })
  }

  const temp = await mkdtemp(join(tmpdir(), 'nue-create-'))
  const archive = join(temp, `${template}.zip`)

  try {
    await Bun.write(archive, zip)

    const cmd = process.platform == 'win32'
      ? ['tar', '-xf', archive, '-C', temp]
      : ['unzip', '-q', archive, '-d', temp]

    const proc = Bun.spawn(cmd, { stdout: 'ignore', stderr: 'pipe' })
    const exitCode = await proc.exited

    if (exitCode !== 0) {
      const stderr = await new Response(proc.stderr).text()
      throw new Error(`Unpacking archive failed with exit code ${exitCode}: ${stderr}`)
    }

    const source = join(temp, template)
    if (!await pathExists(source)) {
      throw new Error(`Template archive does not contain "${template}/"`)
    }

    await mkdir(dirname(target), { recursive: true })
    await cp(source, target, { recursive: true })

  // clean up
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
}
