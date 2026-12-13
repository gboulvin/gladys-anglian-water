// -----------------------------------------------------------------------------
// Dashboard widget: the water consumption at a glance (manifest `widgets`).
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_UNITS,
  WIDGET_COLORS,
} from '@gladysassistant/integration-sdk';
import { MAX_LAG_DAYS } from './anglianWater.js';
import { DEVICE_TYPE, FEATURE } from './devices/smartMeter.js';

const logger = createLogger({ name: 'widgets' });

export const WATER_USAGE_WIDGET = 'water_usage';
const ACTIONS = { REFRESH: 'refresh' };

const t = (en, fr, de, es) => ({ en, fr, de, es });

function lagStatus(meters) {
  if (meters.size === 0) {
    return {
      value: t('No data yet', 'Pas encore de données', 'Noch keine Daten', 'Sin datos aún'),
      color: WIDGET_COLORS.NEUTRAL,
    };
  }
  const lag = Math.max(...[...meters.values()].map((m) => m.lagDays ?? MAX_LAG_DAYS + 1));
  if (lag > MAX_LAG_DAYS) {
    return {
      value: t(
        `${lag} days behind`,
        `${lag} jours de retard`,
        `${lag} Tage Verzug`,
        `${lag} días de retraso`,
      ),
      color: WIDGET_COLORS.DANGER,
    };
  }
  return {
    value:
      lag <= 1
        ? t('Up to date', 'À jour', 'Aktuell', 'Al día')
        : t(
            `${lag} days behind`,
            `${lag} jours de retard`,
            `${lag} Tage Verzug`,
            `${lag} días de retraso`,
          ),
    color: lag <= 1 ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.WARNING,
  };
}

export const WIDGETS = {
  [WATER_USAGE_WIDGET]: {
    async get(gladys, { service }) {
      logger.debug(`onWidgetGet <- ${WATER_USAGE_WIDGET}`);
      const meters = service.getMeters();
      const components = [];
      for (const serial of meters.keys()) {
        const ids = gladys.externalIds(DEVICE_TYPE, serial);
        components.push(
          {
            type: 'value',
            label: t('Yesterday', 'Hier', 'Gestern', 'Ayer'),
            icon: 'droplet',
            device_feature: ids.feature(FEATURE.YESTERDAY_CONSUMPTION),
          },
          {
            type: 'value',
            label: t('Meter reading', 'Relevé du compteur', 'Zählerstand', 'Lectura del contador'),
            icon: 'gauge',
            device_feature: ids.feature(FEATURE.READING),
          },
          {
            type: 'chart',
            device_features: [ids.feature(FEATURE.YESTERDAY_CONSUMPTION)],
            interval: 'last-week',
            chart_type: 'bar',
            title: t(
              'Daily consumption',
              'Consommation quotidienne',
              'Tagesverbrauch',
              'Consumo diario',
            ),
            unit: DEVICE_FEATURE_UNITS.LITER,
          },
        );
      }
      components.push(
        {
          type: 'status',
          items: [
            {
              label: t('Meter data', 'Données du compteur', 'Zählerdaten', 'Datos del contador'),
              icon: 'clock',
              ...lagStatus(meters),
            },
          ],
        },
        {
          type: 'button',
          label: t('Refresh now', 'Rafraîchir', 'Jetzt aktualisieren', 'Actualizar ahora'),
          icon: 'refresh-cw',
          style: 'secondary',
          action: { key: ACTIONS.REFRESH },
        },
      );
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, service }) {
      logger.info(`onWidgetAction <- ${WATER_USAGE_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await service.refresh({ force: true });
        return t(
          'Data refreshed.',
          'Données rafraîchies.',
          'Daten aktualisiert.',
          'Datos actualizados.',
        );
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
