# Anglian Water

Anglian Water smart meter: hourly and daily water consumption, read from the Anglian Water cloud (United Kingdom only).

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Anglian Water** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

You need an Anglian Water account whose billing account has a smart or enhanced smart meter (basic meters read by hand are not supported).

- **Account number**: printed on your latest bill.
- **Refresh token**: the OAuth refresh token of your Anglian Water My Account session. This integration does not reproduce the interactive sign-in (e-mail, password, e-mail code): you provide the token, and the integration keeps the newest one it receives in its private `/data` volume.
- **Refresh interval**: how often the cloud is read (one hour by default). The meter data lags by about a day, up to four.

Use **Test the connection** to check the credentials, then run a device scan.

## Usage

Each smart meter becomes a device with four sensors: the meter reading (m³), yesterday's consumption (L), the latest hourly consumption (L) and yesterday's water cost (£, when your tariff provides it).

## Scenes and dashboards

- Trigger **New meter reading**: a newer reading arrived (variables: reading, consumption).
- Trigger **Meter data delayed**: no new reading for more than four days (variable: days behind).
- Scene action **Refresh water data**: reads the cloud now, at most once a minute (outputs: meters, yesterday's consumption).
- Widget **Water consumption**: yesterday's consumption, meter reading, a weekly chart, data freshness and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-anglian-water/issues).
