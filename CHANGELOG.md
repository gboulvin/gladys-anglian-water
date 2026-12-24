# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- An Anglian Water server that never answers no longer blocks the integration for up to five minutes: every request now gives up after 15 seconds.

## [1.1.0] - 2026-12-13

### Added

- First version of the Anglian Water integration: one device per smart water meter (meter reading, yesterday's consumption, latest hourly consumption, yesterday's water cost), read from the Anglian Water cloud.
- Scene triggers `new_reading` and `data_delayed`, scene action `refresh_data`, and the `water_usage` dashboard widget.
- Manifest texts and documentation in English, French, German and Spanish; integration limited to the United Kingdom (`GB`), cloud transport only.

### Changed

- `@gladysassistant/integration-sdk` checked: `0.16.1` is already the latest release.

### Fixed

- The `account_number` configuration field now uses the `string` type, as the store requires (it refused `text`).

### Removed

- The template demo devices (weather station, plug, light, switch, motion sensor, camera) and the Open-Meteo example.

[Unreleased]: https://github.com/gboulvin/gladys-anglian-water/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-anglian-water/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-anglian-water/releases/tag/v1.1.0
