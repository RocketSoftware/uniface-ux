# Datagrid

## Overview

The `Datagrid` widget is a composite of several widget classes that work together to deliver a dynamic, structured tabular control that displays and organizes data in rows and columns. Each class plays a distinct role in rendering and managing different parts of the grid. The widget is implemented using the Fluent Web Component `fluent-data-grid` and follows the Fluent Design System.

## Widget Breakdown

The below breakdown highlights how the DataGrid is assembled from multiple widget classes, each responsible for a specific layer of the grid's functionality. These classes interact with Fluent Web Components to render the final UI, but the core logic and structure are defined within the UX Widget Framework.

### Widget Class Roles

| Widget Class           | Role Description                                                                 |
|------------------------|----------------------------------------------------------------------------------|
| `DataGridCollection`   | Acts as the container for the entire grid. It wraps the Fluent Web Component `fluent-data-grid` component and manages layout and structure, focus mode, keyboard navigation and focus tracking. |
| `DataGridColumnHeader` | Represents individual column headers. It maps the column’s `label-text` to a span inside `fluent-data-grid-cell`. |
| `DataGridOccurrence`   | Represents a single row in the grid. It dynamically injects field widgets into `fluent-data-grid-row` elements. It owns the `detail` trigger: it detects the activation gestures (click, Enter) on its own row, raises `uf-row-activation`, and maintains `aria-current`. |
| `DataGridField`        | Represents individual data cells. It maps field content into `fluent-data-grid-cell` elements for display. |

## Extensions

To improve consistency and overall usability, the widget has been extended with several features not provided by the Fluent Web Component.

### Label Support

The widget has been extended with a group-level label using a label slot inside the shadow root. This improves accessibility and clarity in form layouts. The label slot is mapped to the `label-text` widget property.

### Value Refresh Support

The `Datagrid` widget extends the `setProperties()` method to support dynamic value formatting and refresh behavior. This enhancement ensures that when certain properties change, such as `value`, `error`, or `readonly`. This allows the widget to respond intelligently to runtime changes and maintain accurate, formatted content in the grid cells.

### Focus Mode

The `focus-mode` property sets how keyboard focus moves through the grid. With `cell` (the default), every cell is a navigation stop, as in the Fluent data grid. With `composite`, the row is the first stop and its cells are reached with the Right arrow (Left arrow in right-to-left layouts).

Tab enters and leaves the grid in a single stop and returns to the last focused row or cell; on first entry, focus goes to the first header cell. In `composite` mode, Tab returns to the last focused row, also when a cell of that row had focus. When that row is gone after a refresh, focus goes to the nearest remaining row. A click on a cell focuses the cell in `cell` mode and the row in `composite` mode.

### Row Activation

The `detail` trigger is an occurrence-level trigger, so it runs in the context of the activated occurrence. It is fired by a single click on a row or one of its cells, and by Enter on a row or cell. A double click fires it once.

The trigger is not fired when the gesture starts in an interactive control inside a cell (such as a button, link, input, or Fluent control), when the click ends a text selection in the row, for a right-click, for a held-down Enter, when the event was already handled, or when Ctrl, Shift, or Meta is held (and Alt for Enter).

While the UI is blocked (for example while a request is processed), the trigger is not fired, the grid does not respond to the navigation keys, and a click does not move the focus. Rows show a not-allowed cursor and no hover fill.

### Active Row

The widget does not mark the active row. To mark a row as active, set the occurrence property `class:u-active` to true. The row then shows a 3 px accent bar at its start edge and a background tint across the full row width, and the widget sets `aria-current="true"` on it for assistive technology.

### Keyboard Navigation

In `cell` mode, the keyboard navigation is that of the Fluent data grid. The widget adds Ctrl+End (last cell of the grid), Enter (row activation), Escape (from a widget inside a cell back to the cell), and swaps Left and Right in right-to-left layouts.

In `composite` mode, Up and Down, Page Up and Page Down, and Ctrl+Home and Ctrl+End move between rows, as do Home and End on a row. Right enters the cells of the row, and Home and End on a cell go to the first and last cell. Left from the first cell and Escape on a cell return to the row.

## Documentation

1. [Uniface Widget](https://docs.rocketsoftware.com/csh?context=60003&pubname=uniface2_104)
2. [Fluent Web Component](https://learn.microsoft.com/en-us/fluent-ui/web-components/)
3. [UX Widget Framework](../framework/README.md)

## Configuration

In a default installation, configuration files are located in the `<uniface_install>/uniface/adm` folder.

#### `usys.ini` - Logical to Physical Widget Mapping
```ini
[webentitywidgets]
ux-DataGrid=uxDataGrid
```

#### `web.ini` - Physical Widget Configuration
```ini
[uxDataGrid]
widget_class=UX.DataGridCollection
collection_widget_class=UX.DataGridCollection
occurrence_widget_class=UX.DataGridOccurrence
module=$LIBURL/ux/unifaceux.min.js
css=$LIBURL/ux/unifaceux.min.css
ulayout=TAG=span;CHARACTERS= ;HTMLATTRIBUTES=id=ubinding
properties=grp:datagrid;html:base-layer-luminance
uxInterfaceVersion=2
```

> Note: The location of the widget’s JavaScript and CSS files may vary depending on bundling. The path is relative to the virtual-root.

#### `uproperties.ini` - IDE Property Inspector Configuration

The properties supported by the widget can be found in uproperties.ini.

## Customization

There are several ways to customize or enhance the widget's behavior. It is recommended to extend the widget class rather than modify it directly.
This ensures easier maintenance and compatibility with future updates to the base widget.

#### Steps to Extend a Widget

Extending `DataGrid` will involve customizing multiple widget classes that work together to render the full structure. The general steps are:

1. Create one or more widget classes that inherit from the base classes. For example:- `DataGridCollection`, `DataGridOccurrence`, `DataGridField`, or `DataGridColumnHeader`.
2. Override, remove, or add functionality as needed in each class to support your specific layout, behavior, or data handling.
3. Add the widget configuration in `web.ini` to reference your custom classes and ensure they are correctly mapped.
4. If needed, define additional properties in `uproperties.ini` to expose new customization options in the IDE.

> Note: Since entity-level widgets encapsulate multiple field-level widgets, extensions may vary depending on which part of the grid you want to customize, collection layout, row rendering, or individual cell behavior.
