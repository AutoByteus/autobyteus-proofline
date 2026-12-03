/** @type {import('@autobyteus/application-devkit').ApplicationDevkitConfig} */
export default {
  source: {
    frontendDir: 'src/frontend',
    backendDir: 'src/backend',
    agentsDir: 'src/agents',
    agentTeamsDir: 'src/agent-teams',
  },
  output: {
    packageRoot: 'dist/importable-package',
  },
  standalone: {
    enabled: true,
  },
  frontend: {
    entryPoint: 'app.js',
    entryHtml: 'index.html',
  },
  backend: {
    entryPoint: 'index.js',
    targetRuntimeSemver: '>=22',
    supportedExposures: {
      queries: true,
      commands: true,
      routes: false,
      graphql: false,
      notifications: false,
      eventHandlers: false,
      webSockets: true,
    },
    migrationsDir: 'migrations',
    assetsDir: 'assets',
  },
};
