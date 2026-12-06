#!/usr/bin/env bun

import { styleText } from 'node:util'
import { version } from './system'

// [-npe] --> [-n, -p, -e]
export function expandArgs(args) {
  const arr = []
  args.forEach(str => {
    if (str[0] == '-' && str[1] != '-' && str[2]) {
      str.slice(1).split('').forEach(el => arr.push('-' + el))
    } else {
      arr.push(str)
    }
  })
  return arr
}



export function getArgs(argv) {
  const commands = ['serve', 'dev', 'build', 'preview', 'create', 'push']

  // default values
  const args = { paths: [] }
  let opt

  expandArgs(argv).forEach((arg) => {

    // skip
    if (arg == '--') {

    // command
    } else if (!args.cmd && commands.includes(arg)) {
      args.is_prod = arg == 'build'
      args.cmd = arg

    // options
    } else if (!opt && arg[0] == '-') {

      // global options
      if (['-h', '--help'].includes(arg)) args.help = true
      else if (['-v', '--version'].includes(arg)) args.version = true
      else if (['-s', '--silent'].includes(arg)) args.silent = true
      else if (arg == '--serve') args.open_browser = true
      else if (['--verbose'].includes(arg)) args.verbose = true

      // dev & preview options
      else if (['-p', '--port'].includes(arg)) opt = 'port'

      // create options
      else if (arg == '--spa') args.spa = true
      else if (arg == '--mpa') args.mpa = true
      else if (arg == '--force') args.force = true
      else if (arg == '--template') opt = 'template'
      else if (arg == '--dir') opt = 'dir'

      // build options
      else if (['-n', '--dry-run'].includes(arg)) args.dryrun = true
      else if (['-i', '--init'].includes(arg)) args.init = true
      else if (['--clean'].includes(arg)) args.clean = true

      // values

      // bad argument
      else throw `Unknown option: "${arg}"`

    // values
    } else if (opt) {
      args[opt] = 1 * arg || arg
      opt = null

    } else {
      args.paths.push(arg)
    }
  })

  if (opt) throw `${opt} not set`

  return args
}

const HELP = `
Usage
  nue3 [command] [options] [file_matches]
  nue3 -v or --version
  nue3 -h or --help

Commands
  serve     Start development server (default command)
  build     Build a production site
  preview   Preview the production site
  create    Scaffold a project from a starter template

Options
  -p or --port          Serve/preview the site on this port
  --serve               Open the development server in your default browser
  -n or --dry-run       Show what would be built. Does not build anything
  -s or --silent        Suppress output messages
  -i or --init          Build Nue runtime files (rare need)
  --verbose             Show detailed output
  --clean               Clean output directory before building

Create options
  (no arguments)        Start the interactive project wizard
  --spa                 Scaffold the SPA starter
  --mpa                 Scaffold the MPA (blog) starter
  --template <name>     minimal | blog | spa | full | mpa
  --dir <path>          Directory containing local template zips
  --force               Overwrite an existing project directory

File matches
  Only build files that match the rest of the arguments. For example:
  "nue3 build .ts .css" builds all TypeScript and CSS files

Examples
  # serve current directory
  nue3

  # build all Markdown and CSS files
  nue3 build .md .css

  # build with verbose output
  nue3 build --verbose

  # preview on specific port
  nue3 preview --port 8080

  # interactive wizard
  nue3 create

  # create a named SPA project
  nue3 create my-app --spa

  # create a named MPA (content) project
  nue3 create my-site --mpa

  # Bun-style: template first, project name second
  nue3 create spa my-app

  # pick a specific template
  nue3 create my-app --template full

  # more examples
  https://nuejs.org/docs/cli

 ┏━┓┏┓┏┳━━┓
 ┃┏┓┫┃┃┃┃━┫  ${version}
 ┃┃┃┃┗┛┃┃━┫  nuejs.org
 ┗┛┗┻━━┻━━┛
`


function format(line) {
  return line.match(/^\w[\w ]+$/) ? styleText(['bold', 'white'],line) // titles
    : '┏┃┗'.includes(line.trim()[0]) ? styleText(['green'], line) // ascii art
    : line.includes('#') ? styleText(['cyan'], line) // comments
    : styleText(['gray'], line)
}

export function printHelp() {
  console.info(HELP.split('\n').map(format).join('\n'))
}


function printVersion() {
  console.log(`nue3 ${ version } • Bun ${ Bun.version }`)
}

async function run(args) {

  // help
  if (args.help) return printHelp()

  // version
  printVersion()
  if (args.version) return


  // command
  const { cmd, paths } = args

  // create
  if (cmd == 'create') {
    const { create, NAMES } = await import('./cmd/create')
    const [ first, second ] = paths
    const hasSelector = args.template || args.spa || args.mpa
    const isTemplate = first && NAMES.includes(first)
    const interactive = !hasSelector && !second && (!first || !isTemplate)

    if (interactive) {
      if (!process.stdin.isTTY) {
        console.error('Interactive create requires a terminal. Pass a template or use --spa/--mpa.')
        process.exitCode = 1
        return
      }

      const { runCreateWizard } = await import('./cmd/create-wizard')
      const plan = await runCreateWizard({
        name: first && !isTemplate ? first : undefined,
        dir: args.dir,
        force: args.force,
      })

      if (!plan) {
        process.exitCode = 1
        return
      }

      const created = await create(plan.name, {
        template: plan.template,
        dir: plan.dir || args.dir,
        force: plan.force,
      })

      if (!created) {
        process.exitCode = 1
        return
      }

      try {
        const { configureProject } = await import('./cmd/create-config')
        await configureProject(plan)
      } catch (error) {
        console.error(`Project created, but configuration failed: ${error.message}`)
        process.exitCode = 1
      }

      return created
    }

    const created = await create(first, {
      name: second,
      template: args.template,
      spa: args.spa,
      mpa: args.mpa,
      dir: args.dir,
      force: args.force,
    })
    if (!created) process.exitCode = 1
    return created
  }

  // push (not available in this fork yet)
  if (cmd == 'push') {
    console.error('The push command is not available in this fork yet.')
    process.exitCode = 1
    return
  }

  // config
  const { readSiteConf } = await import('./conf')
  const conf = await readSiteConf(args)
  if (!conf) return console.error('Not a Nue directory')

  // preview
  if (cmd == 'preview') {
    const { preview } = await import('./cmd/preview')
    return await preview(conf, args)
  }

  // site
  const { createSite } = await import('./site')
  const site = await createSite(conf)

  // build
  if (cmd == 'build' || paths.length) {
    const { build } = await import('./cmd/build')
    await build(site, args)

  // dev | serve
  } else if (!cmd || cmd == 'dev' || cmd == 'serve') {
    const { serve } = await import('./cmd/serve')
    await serve(site, args)
  }

}

const { argv } = process

if (argv[1].endsWith('cli.js')) {
  const args = getArgs(argv.slice(2))
  await run(args)
}

