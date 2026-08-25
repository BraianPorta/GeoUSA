import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

redirectUnknownPathToBase();

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));

function redirectUnknownPathToBase(): void {
  const baseUrl = new URL(document.baseURI);
  const currentUrl = new URL(window.location.href);
  const basePath = baseUrl.pathname;
  const isBasePath = currentUrl.pathname === basePath;

  if (isBasePath && !currentUrl.search && !currentUrl.hash) {
    return;
  }

  window.history.replaceState(null, '', basePath);
}
