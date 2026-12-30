// @ts-check
import { Widget } from "../framework/common/widget.js";
import { WorkerBase } from "../framework/common/worker_base.js";
import { Element } from "../framework/workers/element.js";
import { getWidgetClass, registerWidgetClass } from "../framework/common/dsp_connector.js";
import { AttributeString } from "../framework/workers/attribute_string.js";
import { AttributeSlot } from "../framework/workers/attribute_slot.js";
import { AttributeChoice } from "../framework/workers/attribute_choice.js";
import { StyleClassToggle } from "../framework/workers/style_class_toggle.js";
import { ElementIconText } from "../framework/workers/element_icon_text.js";
import { StyleClassManager } from "../framework/workers/style_class_manager.js";
import { EventTrigger } from "../framework/workers/event_trigger.js";
import { AttributeFormattedValue } from "../framework/workers/attribute_formatted_value.js";
import { AttributeNumber } from "../framework/workers/attribute_number.js";
import { WidgetOccurrence } from "../framework/workers/widget_occurrence.js";

// Optimized way to reduce the size of bundle, only import necessary fluent-ui components
import {
  fluentDesignSystemProvider,
  fluentDataGrid,
  fluentDataGridCell,
  fluentDataGridRow,
  provideFluentDesignSystem
} from "@fluentui/web-components";

provideFluentDesignSystem().register(fluentDesignSystemProvider(), fluentDataGrid(), fluentDataGridCell(), fluentDataGridRow());

/**
 * This file describes all widget classes needed to construct the DataGrid entity widget.
 */

/**
 * DataGrid Collection class
 * @export
 * @class DataGridCollection
 * @extends {Widget}
 */
export class DataGridCollection extends Widget {

  /**
   * Initialize as static at derived level, so definitions are unique per widget class.
   * @static
   */
  static subWidgets = {};
  static subWidgetWorkers = [];
  static defaultValues = {};
  static setters = {};
  static getters = {};
  static triggers = {};
  static uiBlocking = "";

  /**
   * Selectors and key sets used by the grid behavior.
   * @static
   */
  static headerRowSelector = ".u-datagrid-header-row";
  static contentRowSelector = ".u-datagrid-content-row";
  static cellSelector = "[role=\"gridcell\"],[role=\"columnheader\"]";
  static navigationKeys = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"]);
  static gridPartTags = new Set(["fluent-data-grid", "fluent-data-grid-row", "fluent-data-grid-cell"]);

  /**
   * Elements, that handle (part of) their own gestures. A gesture starting in one of them
   * never activates the row and never is treated as grid navigation.
   * @static
   */
  static interactiveSelector = [
    "a[href]", "button", "input", "select", "textarea", "summary", "audio[controls]", "video[controls]",
    "[contenteditable]:not([contenteditable=\"false\"])",
    "[role=\"button\"]", "[role=\"link\"]", "[role=\"checkbox\"]", "[role=\"radio\"]", "[role=\"switch\"]",
    "[role=\"menuitem\"]", "[role=\"tab\"]", "[role=\"combobox\"]", "[role=\"textbox\"]", "[role=\"slider\"]",
    "[role=\"spinbutton\"]", "[role=\"option\"]", "[role=\"listbox\"]", "[role=\"searchbox\"]"
  ].join(",");

  /**
   * True while the UI is blocked (for example during a request): the grid container or the row of the element
   * has the u-blocked class set by the uiblocked property (see blockUI() of Widget).
   * @static
   * @param {HTMLElement} element A row or cell of the grid.
   * @returns {boolean}
   */
  static isGridBlocked(element) {
    return element.closest(".u-datagrid-container.u-blocked, .u-datagrid-content-row.u-blocked") !== null;
  }

  /**
   * True when the event comes from an interactive element (button, link, input, Fluent control, etc.)
   * between the event target and the boundary element, found by checking the composed event path.
   * @static
   * @param {Event} event
   * @param {HTMLElement} boundaryElement The element at which the search stops (not included).
   * @returns {boolean}
   */
  static isEventFromInteractiveElement(event, boundaryElement) {
    for (const node of event.composedPath()) {
      if (node === boundaryElement) {
        break;
      }
      if (node instanceof HTMLElement) {
        const tag = node.localName;
        if (node.matches(DataGridCollection.interactiveSelector) || (tag.startsWith("fluent-") && !DataGridCollection.gridPartTags.has(tag))) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * Private Worker: This worker creates a sub-widget for every child object of type field in objectDefinition.
   * The widget definition is established during processLayout() and cannot be changed afterwards.
   * An exclude property, of which the id is specified by propId, allows exclusion of fields to this process.
   * This property can be set as part of field properties in the IDE. If it evaluates to true, the field is excluded.
   * @export
   * @class SubWidgetsFields
   * @extends {WorkerBase}
   */
  static SubWidgetsFields = class extends WorkerBase {

    /**
     * Creates an instance of SubWidgetsFields.
     * @param {typeof Widget} widgetClass - Specifies the widget class definition the setter is created for.
     * @param {UPropName} propId - Specifies the id of a Boolean property that, if true, excludes the field from the process.
     * @param {string} subWidgetClassName - Specifies the name of the sub-widget to be included for every field.
     */
    constructor(widgetClass, propId, subWidgetClassName) {
      super(widgetClass);
      this.propId = propId;
      this.subWidgetClassName = subWidgetClassName;
      this.registerSubWidgetWorker(widgetClass, this);
      this.registerSetter(widgetClass, "value", this);
      this.registerDefaultValue(widgetClass, "value", null);
      this.registerGetter(widgetClass, "value", this);
    }

    /**
     * Generate and return layout for this setter.
     * @param {UObjectDefinition} objectDefinition
     * @returns {Array<HTMLElement>}
     */
    getLayout(objectDefinition) {
      let excludePropId = this.propId;
      let elements = [];
      let childObjectDefinitions = objectDefinition.getChildDefinitions();
      if (childObjectDefinitions) {
        let subWidgetClass = getWidgetClass(this.subWidgetClassName);
        if (subWidgetClass) {
          childObjectDefinitions.forEach((childObjectDefinition) => {
            const childType = childObjectDefinition.getType();
            let exclude = this.toBoolean(childObjectDefinition.getProperty(excludePropId)) || childType !== "field" || false;
            if (!exclude) {
              const childName = childObjectDefinition.getName().toLowerCase();
              const subWidgetId = `${childType}-${childName}`;
              const subWidgetStyleClass = `u-sw-${childType}-${childName.replace(/\./g, "-")}`;
              let element = document.createElement("span");
              element = subWidgetClass.processLayout(element, childObjectDefinition);
              element.classList.add(subWidgetStyleClass);
              elements.push(element);

              /**
               * Iterate through the properties in childObjectDefinitions and check whether
               * it exists as sub-widget property in the sub-widget.
               * If so, move the property from childObjectDefinition to objectDefinition and set child version to undefined.
               */
              childObjectDefinition.getPropertyNames()?.forEach((propId) => {
                // Look it up in the sub-widget's definition.
                if (this.getNode(subWidgetClass.setters, propId)) {
                  const childPropValue = childObjectDefinition.getProperty(propId);
                  childObjectDefinition.setProperty(propId, undefined);
                  objectDefinition.setProperty(`${subWidgetId}:${propId}`, childPropValue);
                }
              });
              childObjectDefinition.setProperty("org-widget-class", childObjectDefinition.getWidgetClass());
              childObjectDefinition.setWidgetClass("UX.DataGridField");
            }
          });
        } else {
          this.warn(
            "getLayout",
            `Widget definition with name '${this.subWidgetClassName}' is not registered.`,
            "Creation of sub-widget(s) skipped"
          );
        }
      }
      return elements;
    }

    /**
     * Returns the subWidget definitions.
     * @param {UObjectDefinition} objectDefinition
     * @returns {object}
     */
    getSubWidgetDefinitions(objectDefinition) {
      let excludePropId = this.propId;
      let subWidgetDefinitions = {};
      let childObjectDefinitions = objectDefinition.getChildDefinitions();
      if (childObjectDefinitions) {
        let subWidgetClass = getWidgetClass(this.subWidgetClassName);
        if (subWidgetClass) {
          childObjectDefinitions.forEach((childObjectDefinition) => {
            const childType = childObjectDefinition.getType();
            const exclude = this.toBoolean(childObjectDefinition.getProperty(excludePropId)) || childType !== "field" || false;
            if (!exclude) {
              const childName = childObjectDefinition.getName().toLowerCase();
              const subWidgetId = `${childType}-${childName}`;
              const subWidgetStyleClass = `u-sw-${childType}-${childName.replace(/\./g, "-")}`;
              let subWidgetDefinition = {};
              subWidgetDefinition.class = subWidgetClass;
              subWidgetDefinition.styleClass = subWidgetStyleClass;
              subWidgetDefinition.triggers = [];
              subWidgetDefinition.propPrefix = subWidgetId;
              subWidgetDefinitions[subWidgetId] = subWidgetDefinition;
            }
          });
        }
      }
      return subWidgetDefinitions;
    }

    /**
     * Returns the (field) value back to Uniface.
     * @returns {any}
     */
    getValue(widgetInstance) {
      let value = {};
      Object.keys(widgetInstance.subWidgets).forEach((subWidgetId) => {
        value[subWidgetId] = widgetInstance.subWidgets[subWidgetId].getValue();
      });
      return JSON.stringify(value);
    }

    /**
     * This method is typically used to handle user interactions by registering a callback
     * that will be invoked when the defined event occurs.
     * @param {Widget} widgetInstance
     * @returns
     */
    getValueUpdaters(widgetInstance) {
      this.log("getValueUpdaters", { "widgetInstance": widgetInstance.getTraceDescription() });
      return;
    }
  };

  /**
   * Widget structure
   * @static
   */
  // prettier-ignore
  static structure = new Element(this, "fluent-design-system-provider", "", "", [
    new StyleClassManager(this, ["u-datagrid-container"]),
    new AttributeString(this, "html:title", "title", undefined),
    new AttributeString(this, "html:base-layer-luminance", "baseLayerLuminance", undefined, false),
    new AttributeChoice(this, "responsive-type", "u-responsive-type", ["horizontal-scroll", "wrap"], "horizontal-scroll", true),
    new StyleClassToggle(this, "html:hidden", "u-hidden", false),
    new StyleClassToggle(this, "uiblocked", "u-blocked", false),
    new AttributeSlot(this),
    new ElementIconText(this, "span", "u-datagrid-labeltext", ".u-datagrid-labeltext", "", "label-text", ""),
    new Element(this, "fluent-data-grid", "u-datagrid", ".u-datagrid", [
      new AttributeString(this, undefined, "role", "grid", false),
      new AttributeString(this, undefined, "tabIndex", "0", false),
      new AttributeString(this, undefined, "generate-header", "default", false),
      new AttributeString(this, undefined, "grid-template-columns", "none", true),
      new AttributeChoice(this, "focus-mode", "u-focus-mode", ["cell", "composite"], "cell", true),
      new Element(this, "fluent-data-grid-row", "u-datagrid-header-row", ".u-datagrid-header-row", [
        new AttributeString(this, undefined, "row-type", "header", false),
        new AttributeString(this, undefined, "role", "row", false),
        new AttributeString(this, undefined, "grid-template-columns", "none", false),
        new this.SubWidgetsFields(this, "exclude", "UX.DataGridColumnHeader")
      ]),
      new WidgetOccurrence(this, "span", "uocc:{{getName()}}")
    ])
  ]);

  /**
   * Creates an instance of DataGridCollection.
   * Initializes the grid state, which is kept per widget instance, and the listeners that are
   * registered on the grid element during onConnect().
   */
  constructor() {
    super();

    /**
     * Last composite mode focus position. For a content row `index` is null until focus leaves the grid, after which
     * `row` is released (the key and index are enough to restore, and the row element may be removed by a refresh).
     * @type {{header: boolean, key: string, row: HTMLElement | null, index: number | null, col: number} | null}
     */
    this.gridFocusPosition = null;
    this.gridColumn = 0;

    this.gridFocusListener = this.onGridFocus.bind(this);
    this.gridFocusInListener = this.onGridFocusIn.bind(this);
    this.gridFocusOutListener = this.onGridFocusOut.bind(this);
    this.gridNavigationKeyListener = this.onGridNavigationKey.bind(this);
    this.gridKeyListener = this.onGridKey.bind(this);
    this.gridClickListener = this.onGridClick.bind(this);
    this.gridMouseDownListener = this.onGridMouseDown.bind(this);
  }

  /**
   * Connects the widget and registers the grid listeners (keyboard model, focus tracking, click rule).
   * Row activation is handled per row by DataGridOccurrence.
   * @param {HTMLElement} widgetElement
   * @param {UObjectDefinition} objectDefinition
   * @returns {Array<Updater> | undefined | null}
   */
  onConnect(widgetElement, objectDefinition) {
    const updaters = super.onConnect(widgetElement, objectDefinition);
    const gridElement = /** @type {HTMLElement | null} */ (widgetElement.querySelector(".u-datagrid"));
    if (gridElement) {
      this.elements.grid = gridElement;

      // The capture-phase focus listener runs before the (bubble) listener of the Fluent grid.
      gridElement.addEventListener("focus", this.gridFocusListener, true);
      gridElement.addEventListener("focusin", this.gridFocusInListener);
      gridElement.addEventListener("focusout", this.gridFocusOutListener);
      gridElement.addEventListener("keydown", this.gridNavigationKeyListener, true);
      gridElement.addEventListener("keydown", this.gridKeyListener);
      gridElement.addEventListener("click", this.gridClickListener);
      gridElement.addEventListener("mousedown", this.gridMouseDownListener, true);
    }
    return updaters;
  }

  /**
   * Focus mode of the grid.
   * @returns {"cell" | "composite"}
   */
  get gridFocusMode() {
    return this.elements.grid.getAttribute("u-focus-mode") === "composite" ? "composite" : "cell";
  }

  /**
   * @param {HTMLElement} element
   * @returns {boolean}
   */
  isGridElementVisible(element) {
    return !element.hidden && element.getClientRects().length > 0;
  }

  /** @returns {HTMLElement | null} */
  getGridHeader() {
    return this.elements.grid.querySelector(DataGridCollection.headerRowSelector);
  }

  /**
   * The item at index, clamped to the bounds of items.
   * @param {Array<HTMLElement>} items
   * @param {number} index
   * @returns {HTMLElement | undefined}
   */
  getClampedItem(items, index) {
    return items[Math.max(0, Math.min(index, items.length - 1))];
  }

  /** @returns {Array<HTMLElement>} */
  getGridRows() {
    return /** @type {Array<HTMLElement>} */ (Array.from(this.elements.grid.querySelectorAll(DataGridCollection.contentRowSelector))).filter((element) =>
      this.isGridElementVisible(element)
    );
  }

  /**
   * The nearest visible content row before or after a row, found by walking the siblings (no grid query).
   * @param {HTMLElement} row
   * @param {boolean} backward
   * @returns {HTMLElement | undefined}
   */
  getAdjacentGridRow(row, backward) {
    let sibling = /** @type {HTMLElement | null} */ (backward ? row.previousElementSibling : row.nextElementSibling);
    while (sibling) {
      if (sibling.matches(DataGridCollection.contentRowSelector) && this.isGridElementVisible(sibling)) {
        return sibling;
      }
      sibling = /** @type {HTMLElement | null} */ (backward ? sibling.previousElementSibling : sibling.nextElementSibling);
    }
    return undefined;
  }

  /**
   * The first or last visible content row of the grid (rows that are direct children of the grid).
   * @param {boolean} last True for the last row.
   * @returns {HTMLElement | undefined}
   */
  getEdgeGridRow(last) {
    let child = /** @type {HTMLElement | null} */ (last ? this.elements.grid.lastElementChild : this.elements.grid.firstElementChild);
    while (child) {
      if (child.matches(DataGridCollection.contentRowSelector) && this.isGridElementVisible(child)) {
        return child;
      }
      child = /** @type {HTMLElement | null} */ (last ? child.previousElementSibling : child.nextElementSibling);
    }
    return undefined;
  }

  /**
   * Moves up to `steps` visible rows from a row.
   * @param {HTMLElement} row
   * @param {number} steps
   * @param {boolean} backward
   * @returns {HTMLElement} The row reached: the last one reached when the edge is hit first (clamped).
   */
  walkGridRows(row, steps, backward) {
    let reached = row;
    for (let step = 0; step < steps; step++) {
      const next = this.getAdjacentGridRow(reached, backward);
      if (!next) {
        break;
      }
      reached = next;
    }
    return reached;
  }

  /**
   * The visible cells of a row. Cells are direct children of their row, so cells of a widget inside a cell are not included.
   * @param {HTMLElement | null} row
   * @returns {Array<HTMLElement>}
   */
  getGridCells(row) {
    if (!row) {
      return [];
    }
    return /** @type {Array<HTMLElement>} */ (Array.from(row.children)).filter(
      (child) => child.matches(DataGridCollection.cellSelector) && this.isGridElementVisible(/** @type {HTMLElement} */ (child))
    );
  }

  /**
   * Resolves the row and cell an element belongs to. Only direct children of the grid are rows and only direct
   * children of a row are its cells, so a grid or cell inside a cell of this row is not mistaken for one of them.
   * @param {EventTarget | null} target
   * @returns {{row: HTMLElement, cell: HTMLElement | null, isHeader: boolean} | null}
   */
  getRowAndCellFromTarget(target) {
    if (!(target instanceof HTMLElement)) {
      return null;
    }
    const row = /** @type {HTMLElement | null} */ (target.closest(`${DataGridCollection.contentRowSelector},${DataGridCollection.headerRowSelector}`));
    if (!row || row.parentElement !== this.elements.grid) {
      return null;
    }
    const cell = /** @type {HTMLElement | null} */ (target.closest(DataGridCollection.cellSelector));
    return {
      row,
      "cell": cell && cell.parentElement === row ? cell : null,
      "isHeader": row.matches(DataGridCollection.headerRowSelector)
    };
  }

  /**
   * @param {HTMLElement | undefined | null} element
   */
  focusGridElement(element) {
    if (!element) {
      return;
    }
    element.focus();
    this.revealGridElement(element);
  }

  /**
   * Makes sure a focused element is not hidden below the sticky header row.
   * @param {HTMLElement} element
   */
  revealGridElement(element) {
    const grid = this.elements.grid;
    const header = this.getGridHeader();
    if (header?.contains(element)) {
      grid.scrollTop = 0;
      return;
    }
    const gridRect = grid.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    const top = gridRect.top + (header && window.getComputedStyle(header).position === "sticky" ? header.offsetHeight : 0);
    if (rect.top < top) {
      grid.scrollTop -= top - rect.top;
    } else if (rect.bottom > gridRect.bottom && grid.scrollHeight > grid.clientHeight) {
      grid.scrollTop += rect.bottom - gridRect.bottom;
    }
  }

  /**
   * Number of rows that fit in one visible page.
   * @param {HTMLElement | undefined} firstRow The first visible content row, which gives the row height.
   * @returns {number}
   */
  getGridPageSize(firstRow) {
    const rowHeight = firstRow?.offsetHeight || 1;
    const headerHeight = this.getGridHeader()?.offsetHeight || 0;
    return Math.max(1, Math.floor((this.elements.grid.clientHeight - headerHeight) / rowHeight));
  }

  /**
   * The element the composite mode tab stop hands focus over to: the last focus position, or
   * the first header cell on first entry.
   * Header positions return to the header cell. For content positions the row is found by id (nearest row by
   * index when gone); that row is the target, even if a cell of it had focus.
   * @returns {HTMLElement | undefined}
   */
  getFocusRestoreTarget() {
    const headerCells = this.getGridCells(this.getGridHeader());
    const rows = this.getGridRows();
    const last = this.gridFocusPosition;
    if (!last) {
      return headerCells[0] || rows[0];
    }
    if (last.header) {
      return this.getClampedItem(headerCells, last.col ?? 0) || rows[0];
    }
    // The index is the fallback: the position stored when focus left the grid, else resolved now when the row is still there.
    const index = last.index ?? (last.row?.parentElement ? this.getGridRowPosition(last.row) : 0);
    return (last.key ? rows.find((candidate) => candidate.id === last.key) : undefined) || this.getClampedItem(rows, index) || headerCells[0];
  }

  /**
   * Composite mode tab stop: the grid is the single tab stop and hands focus over to the remembered row.
   * In cell mode the Fluent grid does this itself (it focuses the remembered cell).
   * @param {FocusEvent} event
   */
  onGridFocus(event) {
    if (event.target !== this.elements.grid || this.gridFocusMode !== "composite") {
      return;
    }
    event.stopImmediatePropagation();
    this.focusGridElement(this.getFocusRestoreTarget());
  }

  /**
   * Composite mode only: applies the grid tab stop and records the focus position and column, which are only
   * used by the composite mode tab stop and row navigation. Focus is not moved here, so a press on a cell
   * can start a text selection (the mouse rule is applied on click, see onGridClick()).
   * In cell mode the Fluent grid owns cell focus and nothing is tracked, so a focus move costs nothing.
   * @param {FocusEvent} event
   */
  onGridFocusIn(event) {
    if (this.gridFocusMode !== "composite") {
      return;
    }
    // The Fluent grid only removes its own tab stop when a cell gets focus, not when a row does.
    this.elements.grid.tabIndex = -1;
    const loc = this.getRowAndCellFromTarget(event.target);
    if (!loc) {
      return;
    }
    const col = loc.cell ? this.getGridCells(loc.row).indexOf(loc.cell) : -1;
    if (col >= 0) {
      this.gridColumn = col;
    }
    // O(1): the row position is only needed when focus leaves the grid (onGridFocusOut) or on restore.
    this.gridFocusPosition = loc.isHeader
      ? {
        "header": true,
        "key": "",
        "row": loc.row,
        "index": -1,
        "col": Math.max(0, col)
      }
      : {
        "header": false,
        "key": loc.row.id,
        "row": loc.row,
        "index": null,
        "col": 0
      };
  }

  /**
   * Composite mode only: when focus leaves the grid, resolves the position of the focused content row once,
   * so the position survives the removal of that row (refresh) while the focus is outside the grid.
   * Focus moves inside the grid do nothing.
   * @param {FocusEvent} event
   */
  onGridFocusOut(event) {
    const last = this.gridFocusPosition;
    if (this.gridFocusMode !== "composite" || !last || last.header || last.index !== null) {
      return;
    }
    if (event.relatedTarget instanceof HTMLElement && this.elements.grid.contains(event.relatedTarget)) {
      return;
    }
    last.index = last.row?.parentElement ? this.getGridRowPosition(last.row) : 0;
    last.row = null;
  }

  /**
   * Position of a content row among the preceding, not hidden content rows. Counts siblings only, so it does not
   * query the grid, filter on visibility or read layout. getFocusRestoreTarget() clamps it to the current rows.
   * O(rows): only called when focus leaves the grid or when the grid takes focus back.
   * @param {HTMLElement} row
   * @returns {number}
   */
  getGridRowPosition(row) {
    let position = 0;
    for (let sibling = row.previousElementSibling; sibling; sibling = sibling.previousElementSibling) {
      if (!(/** @type {HTMLElement} */ (sibling)).hidden && sibling.matches(DataGridCollection.contentRowSelector)) {
        position++;
      }
    }
    return position;
  }

  /**
   * Grid navigation keys (capture phase, so it runs before the Fluent grid, row and cell key handling).
   * Only keys pressed on a row or cell are handled; keys pressed in a widget inside a cell are left alone.
   * - Composite mode: the Fluent grid only knows cell navigation, so row navigation is handled here. On the
   *   header only the keys that lead to a content row are handled, the rest keeps the Fluent behaviour.
   * - Both modes: Left and Right swap in right-to-left layouts, which the Fluent grid does not do.
   * All other cell navigation in cell mode is done by the Fluent grid.
   * Plain grid keys stop propagating. Shift and Ctrl combinations (other than Ctrl+Home/End) are only prevented, so the
   * Fluent handlers skip them while listeners higher up still see them. Alt and Meta combinations are not touched.
   * @param {KeyboardEvent} event
   */
  onGridNavigationKey(event) {
    if (event.defaultPrevented || !DataGridCollection.navigationKeys.has(event.key)) {
      return;
    }
    const loc = this.getRowAndCellFromTarget(event.target);
    if (!loc || (event.target !== loc.row && event.target !== loc.cell)) {
      return;
    }
    if (DataGridCollection.isGridBlocked(loc.row)) {
      // Blocked: no navigation, also not by the Fluent grid. Alt and Meta combinations stay with the browser.
      if (!event.altKey && !event.metaKey) {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }
    const composite = this.gridFocusMode === "composite";
    const ctrlNavigation = event.ctrlKey && (event.key === "Home" || event.key === "End");
    const rtlHorizontal = (event.key === "ArrowLeft" || event.key === "ArrowRight") && this.isGridRtl();
    const handled = composite
      ? !loc.isHeader || ctrlNavigation || rtlHorizontal || event.key === "ArrowDown" || event.key === "PageDown"
      : rtlHorizontal && loc.cell !== null;
    if (!handled) {
      return;
    }

    // Alt and Meta belong to the browser, the OS and application shortcuts (for example Alt+Left for history).
    if (event.altKey || event.metaKey) {
      return;
    }
    if (event.shiftKey || (event.ctrlKey && !ctrlNavigation)) {
      // Not a grid key, but the Fluent handlers ignore modifiers and would move focus out of this model.
      // They skip prevented events, so the event keeps bubbling for listeners higher up (for example Uniface key mapping).
      event.preventDefault();
      return;
    }

    // Plain grid key: keep the Fluent handling away from it.
    event.stopPropagation();
    if (this.navigateGrid(loc, event.key, event.ctrlKey)) {
      event.preventDefault();
    }
  }

  /** @returns {boolean} */
  isGridRtl() {
    return window.getComputedStyle(this.elements.grid).direction === "rtl";
  }

  /**
   * Navigation of the keys handled by onGridNavigationKey(): row navigation in composite mode
   * (Right enters the cells, Left returns to the row) and the Left/Right swap in right-to-left layouts.
   * @param {{row: HTMLElement, cell: HTMLElement | null, isHeader: boolean}} loc
   * @param {string} key
   * @param {boolean} ctrl
   * @returns {boolean} True when the key was handled.
   */
  navigateGrid(loc, key, ctrl) {
    const composite = this.gridFocusMode === "composite";
    const rtl = this.isGridRtl();
    const forward = key === (rtl ? "ArrowLeft" : "ArrowRight");
    const backward = key === (rtl ? "ArrowRight" : "ArrowLeft");
    const header = this.getGridHeader();
    const cells = this.getGridCells(loc.row);
    const onRow = !loc.isHeader && loc.cell === null;
    const col = loc.cell ? cells.indexOf(loc.cell) : Math.max(0, this.gridColumn);

    /** @param {number} cellIndex */
    const goToCell = (cellIndex) => this.focusGridElement(this.getClampedItem(cells, cellIndex));

    // Horizontal moves, Home and End within a row.
    if (forward || backward) {
      if (onRow) {
        if (!forward) {
          return false;
        }
        goToCell(0);
        return true;
      }
      if (composite && backward && col === 0 && !loc.isHeader) {
        this.focusGridElement(loc.row);
        return true;
      }
      goToCell(col + (forward ? 1 : -1));
      return true;
    }
    if ((key === "Home" || key === "End") && !ctrl && !onRow) {
      goToCell(key === "Home" ? 0 : cells.length - 1);
      return true;
    }

    // Row level moves.
    const firstRow = this.getEdgeGridRow(false);
    this.navigateGridRows(loc, key, header, col, firstRow);
    return true;
  }

  /**
   * Row level moves: walks the siblings of the focused row, so the cost does not depend on the number of rows.
   * @param {{row: HTMLElement, cell: HTMLElement | null, isHeader: boolean}} loc
   * @param {string} key
   * @param {HTMLElement | null} header
   * @param {number} col
   * @param {HTMLElement | undefined} firstRow The first visible content row.
   */
  navigateGridRows(loc, key, header, col, firstRow) {
    const row = loc.row;
    if (key === "Home" || key === "End") {
      this.focusGridElement(this.getEdgeGridRow(key === "End"));
    } else if (key === "ArrowDown") {
      // From the header: the first row. On the last row focus stays.
      this.focusGridElement(loc.isHeader ? firstRow : this.getAdjacentGridRow(row, false) || row);
    } else if (key === "PageDown") {
      const page = this.getGridPageSize(firstRow);
      this.focusGridElement(loc.isHeader ? firstRow && this.walkGridRows(firstRow, page - 1, false) : this.walkGridRows(row, page, false));
    } else if (!loc.isHeader) {
      const previous = this.getAdjacentGridRow(row, true);
      if (!previous) {
        // First row: ArrowUp leads to the header cell of the same column, PageUp does nothing.
        if (key === "ArrowUp" && header) {
          this.focusGridElement(this.getClampedItem(this.getGridCells(header), col));
        }
      } else {
        this.focusGridElement(key === "ArrowUp" ? previous : this.walkGridRows(row, this.getGridPageSize(firstRow), true));
      }
    }
  }

  /**
   * Escape, Space and Ctrl+End handling (bubble phase: widgets inside the cells get the first chance).
   * Enter (row activation) is handled by DataGridOccurrence.
   * @param {KeyboardEvent} event
   */
  onGridKey(event) {
    if (event.defaultPrevented) {
      return;
    }
    const loc = this.getRowAndCellFromTarget(event.target);
    if (!loc) {
      return;
    }
    const onRowOrCell = event.target === loc.row || event.target === loc.cell;
    const onContent = onRowOrCell && !loc.isHeader;
    if (event.key !== " " && DataGridCollection.isGridBlocked(loc.row)) {
      return;
    }
    switch (event.key) {
      case "End":
        // Cell mode: the Fluent grid only handles Ctrl+End when it has column definitions, which our rows do not use.
        if (onRowOrCell && event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey && this.gridFocusMode === "cell") {
          const lastCells = this.getGridCells(this.getEdgeGridRow(true) || this.getGridHeader());
          this.focusGridElement(lastCells[lastCells.length - 1]);
          event.preventDefault();
        }
        break;
      case " ":
        // Space is reserved (selection); make sure it does not scroll the page.
        if (onContent) {
          event.preventDefault();
        }
        break;
      case "Escape":
        if (loc.cell && !onRowOrCell) {
          // Widget -> cell.
          loc.cell.focus();
          event.preventDefault();
        } else if (onContent && event.target === loc.cell && this.gridFocusMode === "composite") {
          // Cell -> row. Escape on a row is passed on (for example to close a dialog).
          loc.row.focus();
          event.preventDefault();
        }
        break;
    }
  }

  /**
   * Composite mode mouse rule: a primary click on a cell of a content row moves focus from the cell to its row.
   * It is applied on click, not on press, so a drag or double click can select the text of the cell. It is not
   * applied when the click began in an interactive control (that keeps its focus) or when a text selection
   * touching the row exists. Row activation is handled by DataGridOccurrence.
   * @param {MouseEvent} event
   */
  onGridClick(event) {
    if (event.button !== 0 || this.gridFocusMode !== "composite") {
      return;
    }
    const loc = this.getRowAndCellFromTarget(event.target);
    if (!loc || loc.isHeader || !loc.cell || document.activeElement !== loc.cell || DataGridCollection.isGridBlocked(loc.row)) {
      return;
    }
    if (DataGridCollection.isEventFromInteractiveElement(event, loc.cell)) {
      return;
    }
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed && selection.containsNode(loc.row, true)) {
      return;
    }
    loc.row.focus();
  }

  /**
   * While the UI is blocked, a press on a row or cell does not move the focus (capture phase, so it runs before
   * the row handling). A press on the scrollbar of the grid is not affected.
   * @param {MouseEvent} event
   */
  onGridMouseDown(event) {
    const loc = this.getRowAndCellFromTarget(event.target);
    if (loc && DataGridCollection.isGridBlocked(loc.row)) {
      event.preventDefault();
    }
  }
}

/**
 * DataGrid Column Header widget.
 * This widget has the fluent-data-grid-cell web-component as root element and
 * is mend to be used as child element of a fluent column row.
 * @export
 * @class DataGridColumnHeader
 */
export class DataGridColumnHeader extends Widget {

  /**
   * Initialize as static at derived level, so definitions are unique per widget class.
   * @static
   */
  static subWidgets = {};
  static subWidgetWorkers = [];
  static defaultValues = {};
  static setters = {};
  static getters = {};
  static triggers = {};
  static uiBlocking = "";

  /**
   * Widget structure
   * @static
   */
  // prettier-ignore
  static structure = new Element(this, "fluent-data-grid-cell", "", "", [
    new StyleClassManager(this, ["u-datagrid-header-cell"]),
    new AttributeString(this, undefined, "grid-column", "auto", true),
    new AttributeString(this, undefined, "cell-type", "columnheader", true),
    new AttributeString(this, "column-title", "title", undefined, true),
    new AttributeNumber(this, undefined, "tabIndex", -1, undefined, -1, true),
    new ElementIconText(this, "span", "control-bar", ".control-bar", "", "label-text", "")
  ]);
}

/**
 * DataGrid Occurrence class
 * This widget is the owner of the detail trigger: it detects the row activation gestures (click, Enter) on its
 * own row element, raises the row activation event the trigger is mapped to.
 * A derived widget can override the gesture handlers to change the gestures (for example inline edit on double click).
 * @export
 * @class DataGridOccurrence
 * @extends {Widget}
 */
export class DataGridOccurrence extends Widget {

  /**
   * Initialize as static at derived level, so definitions are unique per widget class.
   * @static
   */
  static subWidgets = {};
  static subWidgetWorkers = [];
  static defaultValues = {};
  static setters = {};
  static getters = {};
  static triggers = {};
  static uiBlocking = "";

  /**
   * Name of the custom event raised on a content row when it is activated (click or Enter).
   * The detail trigger of DataGridOccurrence is mapped to it.
   * @static
   */
  static rowActivationEvent = "uf-row-activation";

  /**
   * Private Worker: This worker creates a placeholder element for every child object of type field in objectDefinition.
   * Every placeholder element will be directly bound to that field object after which Uniface fully maintains the widgets.
   * The widget-classes are provided by Uniface (usys.ini and web.ini).
   * @export
   * @class WidgetsFields
   * @extends {WorkerBase}
   */
  static WidgetsFields = class extends WorkerBase {

    /**
     * Creates an instance of WidgetsFields.
     * @param {typeof Widget} widgetClass - Specifies the widget class definition the worker is created for.
     * @param {string} tagName - Specifies the widget's element tag-name in the skeleton layout.
     * @param {UPropName} propId - Specifies the exclude property id.
     * @param {string} bindingId - Specifies the binding id.
     */
    constructor(widgetClass, tagName, propId, bindingId) {
      super(widgetClass);
      this.tagName = tagName;
      this.propId = propId;
      this.bindingId = bindingId;
    }

    /**
     * Generate and return layout for this worker.
     * @param {UObjectDefinition} objectDefinition
     * @returns {Array<HTMLElement>}
     */
    getLayout(objectDefinition) {
      let excludePropId = this.propId;
      let elements = [];
      let childObjectDefinitions = objectDefinition.getChildDefinitions();
      if (childObjectDefinitions) {
        childObjectDefinitions.forEach((childObjectDefinition) => {
          const childType = childObjectDefinition.getType();
          let exclude = this.toBoolean(childObjectDefinition.getProperty(excludePropId)) || childType !== "field" || false;
          if (!exclude) {
            let element = document.createElement(this.tagName);
            element.id = this.substituteInstructions(childObjectDefinition, this.bindingId);
            elements.push(element);
          }
        });
      }
      return elements;
    }
  };

  /**
   * Private Worker: This worker extends StyleClassManager to also mirror the u-active class of the row as
   * aria-current="true" for assistive technology. The application marks the active row with property class:u-active.
   * As the setter of the class properties is already registered by StyleClassManager,
   * aria-current is synchronized right after the classes are applied.
   * @class StyleClassManager
   * @extends {StyleClassManager}
   */
  static StyleClassManager = class extends StyleClassManager {

    /**
     * Sets aria-current="true" when the row has the u-active class; removes the attribute otherwise.
     * @param {HTMLElement | undefined} row
     */
    static syncAriaCurrent(row) {
      if (row) {
        if (row.classList.contains("u-active")) {
          row.setAttribute("aria-current", "true");
        } else {
          row.removeAttribute("aria-current");
        }
      }
    }

    /**
     * Refreshes the widget based on properties.
     * @param {Widget} widgetInstance
     */
    refresh(widgetInstance) {
      super.refresh(widgetInstance);
      DataGridOccurrence.StyleClassManager.syncAriaCurrent(this.getElement(widgetInstance));
    }
  };

  /**
   * Widget structure
   * @static
   */
  // prettier-ignore
  static structure = new Element(this, "fluent-data-grid-row", "", "", [
    new this.StyleClassManager(this, ["u-datagrid-content-row"]),
    new StyleClassToggle(this, "uiblocked", "u-blocked", false),
    new AttributeString(this, undefined, "row-type", "default", true),
    new AttributeString(this, undefined, "role", "row", false),
    new AttributeString(this, undefined, "tabIndex", "-1", false),
    new AttributeString(this, undefined, "grid-template-columns", "none", false),
    new this.WidgetsFields(this, "span", "exclude", "ufld:{{getName()}}"),
    new EventTrigger(this, "detail", DataGridOccurrence.rowActivationEvent, false)
  ]);

  /**
   * Creates an instance of DataGridOccurrence.
   * Initializes the activation guard and the listeners that are registered during onConnect().
   */
  constructor() {
    super();

    this.pressStartedInWidget = false;

    this.mouseDownListener = this.onRowMouseDown.bind(this);
    this.clickListener = this.onRowClick.bind(this);
    this.keyDownListener = this.onRowKeyDown.bind(this);
  }

  /**
   * Connects the widget and registers the row listeners (press guard, click and Enter activation).
   * @param {HTMLElement} widgetElement
   * @param {UObjectDefinition} objectDefinition
   * @returns {Array<Updater> | undefined | null}
   */
  onConnect(widgetElement, objectDefinition) {
    const updaters = super.onConnect(widgetElement, objectDefinition);
    const row = this.elements.widget;
    row.addEventListener("mousedown", this.mouseDownListener, true);
    row.addEventListener("click", this.clickListener);
    row.addEventListener("keydown", this.keyDownListener);
    return updaters;
  }

  /**
   * Records whether a primary button press began inside an interactive control or widget. The flag is an
   * activation guard for onRowClick(): a click that ends on the row after such a press must not activate it.
   * It is reset on every mouse down, so a non-primary press or a press while the grid is blocked clears it.
   * @param {MouseEvent} event
   */
  onRowMouseDown(event) {
    this.pressStartedInWidget = false;
    if (event.button !== 0 || DataGridCollection.isGridBlocked(this.elements.widget)) {
      return;
    }
    if (DataGridCollection.isEventFromInteractiveElement(event, this.elements.widget)) {
      this.pressStartedInWidget = true;
    }
  }

  /**
   * Single click raises the row activation event. Gestures that are reserved for other purposes are ignored.
   * @param {MouseEvent} event
   */
  onRowClick(event) {
    const row = this.elements.widget;
    if (event.defaultPrevented || event.button !== 0 || event.detail > 1 || event.ctrlKey || event.shiftKey || event.metaKey) {
      return;
    }
    if (DataGridCollection.isGridBlocked(row)) {
      return;
    }
    if (this.pressStartedInWidget || DataGridCollection.isEventFromInteractiveElement(event, row)) {
      return;
    }
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed && selection.containsNode(row, true)) {
      return;
    }
    this.dispatchRowActivationEvent();
  }

  /**
   * Enter on the row or on one of its own cells (not on a widget inside a cell) raises the row activation event.
   * @param {KeyboardEvent} event
   */
  onRowKeyDown(event) {
    const row = this.elements.widget;
    const target = event.target;
    if (event.key !== "Enter" || event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) {
      return;
    }
    if (DataGridCollection.isGridBlocked(row)) {
      return;
    }
    const onOwnCell = target instanceof HTMLElement && target.matches(DataGridCollection.cellSelector) && target.parentElement === row;
    if (target === row || onOwnCell) {
      this.dispatchRowActivationEvent();
    }
  }

  /**
   * Dispatches the row activation event the detail trigger is mapped to.
   * It does not mark the row as active; the application does so with property class:u-active.
   */
  dispatchRowActivationEvent() {
    const row = this.elements.widget;
    row.dispatchEvent(new window.CustomEvent(DataGridOccurrence.rowActivationEvent, {
      "bubbles": true,
      "composed": true,
      "detail": { row }
    }));
  }

  /**
   * Cleans up the widget. The super removes the class: properties (also u-active). Workers are not invoked
   * during cleanup, so aria-current is synchronized here.
   * @param {UPropertyNames} propertyNames
   * @memberof DataGridOccurrence
   */
  dataCleanup(propertyNames) {
    super.dataCleanup(propertyNames);
    DataGridOccurrence.StyleClassManager.syncAriaCurrent(this.elements?.widget);
  }
}

/**
 * DataGrid Field/Cell class
 * @export
 * @class DataGridField
 * @extends {Widget}
 */
export class DataGridField extends Widget {

  /**
   * Initialize as static at derived level, so definitions are unique per widget class.
   * @static
   */
  static subWidgets = {};
  static subWidgetWorkers = [];
  static defaultValues = {};
  static setters = {};
  static getters = {};
  static triggers = {};
  static uiBlocking = "";

  /**
   * This widget transparently maintains properties and triggers.
   * To avoid unwanted warnings on unknown properties, these are suppressed here.
   */
  static reportUnsupportedPropertyWarnings = false;
  static reportUnsupportedTriggerWarnings = false;

  /**
   * Widget structure
   * @static
   */
  // prettier-ignore
  static structure = new Element(this, "fluent-data-grid-cell", "", "", [
    new StyleClassManager(this, ["u-datagrid-content-cell"]),
    new AttributeString(this, undefined, "grid-column", "auto", true),
    new AttributeString(this, undefined, "cell-type", "default", false),
    new AttributeFormattedValue(this, "org-widget-class")
  ]);

  /**
   * This widget specializes the setProperties() method of the widget base class with
   * logic that refreshes the widget based on changes to dynamically determined properties.
   * This method allows the super tp update the widget property state after which it gets
   * the property ids that affect the formatted value from the object widget-class.
   * If one of the properties is changed, the refresh() of worker AttributeFormattedValue is invoked.
   * @param {UData} data
   * @memberof DataGridField
   */
  setProperties(data) {
    let setterPropIds = [
      "html:title",
      "html:disabled",
      "html:readonly",
      "html:hidden",
      "value",
      "error",
      "error-message"
    ];
    super.setProperties(data);
    const objectClassNamePropId = "org-widget-class";
    const objectWidgetName = this.getNode(this.data, objectClassNamePropId);
    if (objectWidgetName) {
      let formattedValueChange = false;
      const objectWidgetClass = getWidgetClass(objectWidgetName);
      if (objectWidgetClass) {
        setterPropIds.push(...objectWidgetClass.getValueFormattedSetters());
      }
      setterPropIds.forEach((propId) => {
        if (this.getNode(data, propId) !== undefined) {
          formattedValueChange = true;
        }
      });
      if (formattedValueChange) {

        /** @type {object} */
        const widgetClass = this.constructor;
        const setter = this.getNode(widgetClass.setters, objectClassNamePropId)[0];
        setter.refresh(this);
      }
    }
  }
}

// Although used internal, this registration is still needed
registerWidgetClass("UX.DataGridColumnHeader", DataGridColumnHeader);
registerWidgetClass("UX.DataGridField", DataGridField);
