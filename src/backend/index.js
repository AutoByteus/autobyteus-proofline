// The application backend: composition only. Pipeline in agent.js, session lifecycle in dossier-route.js, commands in commands.js.
import { defineApplication } from '@autobyteus/application-backend-sdk';
import { askCommand, readFullTextCommand, statusQuery } from './commands.js';
import { dossierRoute } from './dossier-route.js';

export default defineApplication({
  definitionContractVersion: '7',
  queries: { status: statusQuery },
  commands: { ask: askCommand, readFullText: readFullTextCommand },
  webSocketRoutes: [dossierRoute],
});
