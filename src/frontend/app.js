// The page's entry: the SDK starts the application, then hands the page its client.
import { startApplication } from '@autobyteus/application-frontend-sdk';
import { startPage } from '../page/main.js';

startApplication({
  rootElement: document.getElementById('app-root'),
  onBootstrapped: startPage,
});
