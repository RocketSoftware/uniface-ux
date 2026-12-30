# RELEASE NOTE - Uniface UX

## Release 10.4.04.008

- Uniface release: 10.4.04.008
- UX Interface Version: 2

### Features

- `uxDataGrid`:
  - The `detail` trigger is available at occurrence level. It fires when the user clicks a row or one of its cells, or presses Enter on a row.
  - The new `focus-mode` property controls keyboard navigation. It can be set to `cell` (default), where every cell is a navigation stop, or `composite`, where the row is the first stop and its cells are reached with the Right arrow.
  - Keyboard navigation is extended with Tab, Page Up and Page Down, Home and End, Escape, and right-to-left support.
  - A row can be marked as active by setting the occurrence property `class:u-active`. An active row shows an accent bar and a background tint, and has `aria-current="true"`.
  - Rows show a hover tint and a focus ring.

For older releases, see [CHANGELOG.md](CHANGELOG.md)
