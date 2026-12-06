import {
  intro, text, select, confirm, multiselect, isCancel, cancel, note, log,
} from '@clack/prompts'

import { validateProject } from './create.js'

const TEMPLATE_LABELS = {
  minimal: 'Minimal page',
  blog: 'Content site / blog',
  spa: 'Single-page app',
  full: 'Full-stack app',
}

const DATA_LABELS = {
  none: 'no data layer',
  json: 'JSON models',
  proxy: 'proxy backend',
}

const DESIGN_LABELS = {
  template: 'template default',
  inline: 'minimal / inline CSS',
  layered: 'layered external CSS',
}

function cancelled() {
  cancel('Cancelled')
  return null
}

function validProject(value) {
  try {
    validateProject(value)
  } catch (error) {
    return error.message
  }
}

export async function runCreateWizard({ name: defaultName, dir, force } = {}) {
  intro('nue3 create')

  const name = await text({
    message: 'Project name',
    placeholder: 'my-app',
    defaultValue: defaultName || 'my-app',
    validate: validProject,
  })
  if (isCancel(name)) return cancelled()

  const basename = name.replace(/[\\/]+$/, '').split(/[\\/]/).pop()

  const title = await text({
    message: 'Site title',
    placeholder: basename,
    defaultValue: basename,
  })
  if (isCancel(title)) return cancelled()

  const template = await select({
    message: 'What are you building?',
    options: [
      { value: 'minimal', label: 'Minimal page', hint: 'single HTML + CSS' },
      { value: 'blog', label: 'Content site / blog', hint: 'MPA, Markdown, collections' },
      { value: 'spa', label: 'Single-page app', hint: 'client routing + state' },
      { value: 'full', label: 'Full-stack app', hint: 'MPA + admin, login, contact' },
    ],
  })
  if (isCancel(template)) return cancelled()

  const hasTemplateServer = template == 'spa' || template == 'full'
  const dataOptions = [
    { value: 'json', label: 'JSON models', hint: 'local dev server + JSON data' },
    { value: 'proxy', label: 'Proxy existing backend', hint: 'server.url + routes' },
  ]
  if (template != 'full') {
    dataOptions.push({ value: 'none', label: 'No data layer', hint: 'static project' })
  }

  const data = await select({
    message: 'Data layer',
    options: dataOptions,
    initialValue: hasTemplateServer ? 'json' : 'none',
  })
  if (isCancel(data)) return cancelled()

  let proxyUrl = ''
  let proxyRoutes = []

  if (data == 'proxy') {
    proxyUrl = await text({
      message: 'Backend URL',
      placeholder: 'http://localhost:5000',
      validate: value => /^https?:\/\//.test(value) ? undefined : 'Enter an http:// or https:// URL',
    })
    if (isCancel(proxyUrl)) return cancelled()

    const routes = await text({
      message: 'Proxy routes',
      placeholder: '/api/ /private/',
      defaultValue: '/api/',
    })
    if (isCancel(routes)) return cancelled()

    proxyRoutes = routes.trim().split(/\s+/).filter(Boolean)
    if (!proxyRoutes.length) proxyRoutes = ['/api/']
  }

  const design = await select({
    message: 'Design system',
    options: [
      { value: 'template', label: 'Template default', hint: 'keep the starter design' },
      { value: 'inline', label: 'Minimal / inline CSS', hint: 'design.inline_css: true' },
      { value: 'layered', label: 'Layered external CSS', hint: 'design.layers + inline_css: false' },
    ],
  })
  if (isCancel(design)) return cancelled()

  const transitions = await confirm({
    message: 'Enable page view transitions?',
    initialValue: true,
  })
  if (isCancel(transitions)) return cancelled()

  const extras = await multiselect({
    message: 'Extras',
    required: false,
    options: [
      ...(template == 'blog' || template == 'full' ? [
        { value: 'sitemap', label: 'Sitemap' },
        { value: 'rss', label: 'RSS feed' },
      ] : []),
      { value: 'git', label: 'Initialize git repository' },
    ],
    initialValues: template == 'blog' || template == 'full' ? ['sitemap', 'rss'] : [],
  })
  if (isCancel(extras)) return cancelled()

  note([
    `Project:   ${name}`,
    `Template:  ${TEMPLATE_LABELS[template]}`,
    `Data:      ${DATA_LABELS[data]}${data == 'proxy' ? ` (${proxyUrl})` : ''}`,
    `Design:    ${DESIGN_LABELS[design]}`,
    `Motion:    ${transitions ? 'view transitions' : 'none'}`,
    `Extras:    ${extras.length ? extras.join(', ') : 'none'}`,
  ].join('\n'), 'Summary')

  const proceed = await confirm({
    message: 'Create this project?',
    initialValue: true,
  })
  if (isCancel(proceed)) return cancelled()
  if (!proceed) {
    log.info('Nothing was created.')
    return null
  }

  return {
    name,
    title,
    template,
    data,
    proxyUrl,
    proxyRoutes,
    design,
    transitions,
    extras,
    dir,
    force,
  }
}
