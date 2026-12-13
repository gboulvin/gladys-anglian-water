// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration.
//
// Role of this file: wire the SDK to the meter service (src/meters.js). This file only:
//   1. instantiates the SDK (connection, auth, reconnection: handled for you);
//   2. registers the event handlers BEFORE connect();
//   3. connects and publishes the discovered devices.
//
// Environment variables provided by the Gladys supervisor to the container:
//   - GLADYS_HOST_API_URL         (host API URL)
//   - GLADYS_INTEGRATION_TOKEN    (integration-scoped JWT)
//   - GLADYS_INTEGRATION_SELECTOR (integration identifier)
// The SDK reads them automatically: `new GladysIntegration()` is enough.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { createMeterService } from './src/meters.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = createMeterService(gladys, { dataDir: process.env.GLADYS_DATA_DIR ?? '/data' });

let config = normalizeConfig();

// Publish the meters of the account as discoverable devices.
async function publishDevices() {
  await gladys.publishDiscoveredDevices(await service.discover());
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await publishDevices();
});

// Polled once a minute by Gladys; the service applies the user's interval.
gladys.onPoll(async () => {
  if (!service.isConfigured()) return;
  await service.refresh();
});

// Configuration screen button: check the credentials against the cloud.
gladys.onAction('test_connection', async () => {
  await service.refresh({ force: true });
  const count = service.getMeters().size;
  return {
    en: `Connection OK: ${count} smart meter(s) found.`,
    fr: `Connexion OK : ${count} compteur(s) intelligent(s) trouvé(s).`,
    de: `Verbindung OK: ${count} Smart Meter gefunden.`,
    es: `Conexión OK: ${count} contador(es) inteligente(s) encontrado(s).`,
  };
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, () => handler(gladys, { service }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, service }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, service }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await service.configure(config);
  if (service.isConfigured()) await publishDevices();
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await service.configure(config);
    if (!service.isConfigured()) {
      await gladys.setConnectionStatus(false, {
        en: 'Enter your refresh token and account number in the configuration.',
        fr: 'Saisissez votre jeton de rafraîchissement et votre numéro de compte dans la configuration.',
        de: 'Geben Sie Ihr Refresh-Token und Ihre Kontonummer in der Konfiguration ein.',
        es: 'Introduzca su token de actualización y su número de cuenta en la configuración.',
      });
      return;
    }
    await publishDevices();
    refreshWidgets(gladys);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    // Never log the credentials: the message of the client holds none.
    logger.error('Post-connection initialization failed', err.message);
    await gladys
      .setConnectionStatus(false, {
        en: 'Could not reach Anglian Water, check the credentials and the logs.',
        fr: 'Anglian Water est injoignable, vérifiez les identifiants et les logs.',
        de: 'Anglian Water ist nicht erreichbar, prüfen Sie Zugangsdaten und Logs.',
        es: 'No se puede acceder a Anglian Water, revise las credenciales y los logs.',
      })
      .catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Anglian Water integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
