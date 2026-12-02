# RELEASE NOTE - Uniface UX

## Release 10.4.04.006

- Uniface release: 10.4.04.006
- UX Interface Version: 2

### Features

- `UX-Widgets`:
  - A `formatting` is now available to all field level UX widgets when a valid data type is set and client-side formatting is not suppressed.

- `uxButton`, `uxPlainText`, `uxTextField`:
  - The widget displays the formatted value when a `formatting` is available. If formatting fails, the raw value is shown and a format error is applied (for `uxButton`, the error is logged to the console).

- `uxTextField`:
  - The new `show-input-hint` property controls whether the expected input format is shown as a placeholder. It can be set to `as-placeholder` (default) or `none`. A placeholder that is set explicitly always takes precedence.

### Bug Fixes

- `UX-Widgets`:
  - Updated documentation links in all widget README files to point to the latest Uniface documentation.

For older releases, see [CHANGELOG.md](CHANGELOG.md)
