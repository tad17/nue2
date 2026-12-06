
# Command line interface
Nuekit provides a simple command line interface for developing and building websites. The CLI follows UNIX conventions with short flags, long options, and predictable behavior.

## Installation

```bash
bun install --global nue3-kit
```

The `nue3` command becomes available globally after installation.

## Basic usage

```bash
nue3 [command] [options] [file_matches]
```

If no command is specified, `dev` is used by default:

```bash
nue3                    # same as "nue3 dev"
nue3 --port 8080        # serve on port 8080 (default 4000)
nue3 build              # build production site
nue3 preview            # preview built site
```

## Commands

### dev (default)
Start the development server with hot reloading:

```bash
nue3 dev
nue3 serve              # alias to dev
nue3                    # short alias
nue3 --port 8080        # serve on specific port
```

The development server starts at http://localhost:4000 (by default)


### build
Build the production site:

```bash
nue3 build              # build entire site
nue3 build --clean      # clean output directory first
nue3 build --dry-run    # show what would be built
nue3 build --init       # build Nue runtime files (rare need)
```

Built files go to the `.dist` directory by default.

### preview

Preview the production build locally:

```bash
nue3 preview              # preview on default port (4000)
nue3 preview --port 8080  # preview on specific port
```

This serves the built files from `.dist` directory. For SPAs, set
`site.spa: true` in `site.yaml` so extensionless routes such as `/app/123`
fall back to `index.html`.

### create

Create a new project from a starter template:

```bash
# interactive wizard
nue3 create

# named projects with an architecture shortcut
nue3 create my-app --spa
nue3 create my-site --mpa

# specific template
nue3 create my-app --template full

# Bun-style: template first, project name second
nue3 create spa my-app
```

The wizard asks for the project type, data layer, design strategy, page
transitions, and extras, then writes the matching `site.yaml` configuration.

Options:

```text
--spa                 Use the SPA starter
--mpa                 Use the MPA (blog) starter
--template <name>     minimal | blog | spa | full | mpa
--dir <path>          Directory containing local template zips
--force               Overwrite an existing project directory
```

If the project name is omitted (`nue3 create spa`), the template name is used
as the directory name. Issue `nue3` from the new directory and the site is
served at http://localhost:4000


## Global options

### -p, --port

Set the port for serve or preview:

```bash
nue3 --port 3000        # serve on port 3000
nue3 preview --port 8080 # preview on port 8080
```

### -h, --help

Show help information:

```bash
nue3 --help
nue3 -h
```

### -v, --version

Show version information:

```bash
nue3 --version
nue3 -v
```

Displays both Nue and Bun versions.

### -s, --silent

Suppress output messages:

```bash
nue3 build --silent     # build without progress messages
```

### --verbose

Show detailed output:

```bash
nue3 build --verbose    # detailed build information
```

## Build options

### -n, --dry-run

Show what would be built without actually building:

```bash
nue3 build --dry-run    # preview build process
```

Useful for testing build configuration.

### -i, --init

Build Nue runtime files to `.dist/@nue` directory:

```bash
nue3 build --init
```

This creates the minified JavaScript files needed for client-side functionality. This is done automatically on the first build, or if the Nue version changes. This is mostly for the developers of Nue so you rarely need to do this.

### --clean

Clean the output directory before building:

```bash
nue3 build --clean      # remove .dist then build
```

## File matching

Target specific file types by adding patterns:

```bash
nue3 build .md          # build only Markdown files
nue3 build .css .js     # build CSS and JavaScript files
nue3 .html              # serve only HTML files
```

Patterns match file extensions. Multiple patterns are combined with OR logic.

### Examples

```bash
# Build only content files
nue3 build .md .yaml

# Serve only stylesheets
nue3 .css

# Build everything except specific types
nue3 build --verbose

# Preview with custom port
nue3 preview --port 5000
```

## Configuration

The CLI reads configuration from `site.yaml`. See [Configuration reference](/docs/configuration) for all available options.

## Troubleshooting

### Command not found

If `nue3` command is not found after installation:

```bash
# Check if Bun is in PATH
which bun

# Install globally
bun install --global nue3-kit
```

### Permission denied
On some systems you may need to make the binary executable:

```bash
chmod +x node_modules/.bin/nue3
```

### Port already in use
If the default port is taken, specify a different one:

```bash
nue3 --port 3001
```

