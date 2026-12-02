// @ts-check

/**
 * @typedef {import("./widget.js").Widget} Widget
 */

import { WorkerBase } from "./worker_base.js";

/**
 * AttributeBase worker is an abstract Html-attribute base worker.
 * This worker is the abstract base class for all workers that maintain an attribute of an element.
 * This class provides a common foundation for attribute workers and includes utility methods,
 * to update the attribute value of the associated DOM element.
 * @export
 * @class AttributeBase
 * @abstract
 * @extends {WorkerBase}
 */
export class AttributeBase extends WorkerBase {

  /**
   * Creates an instance of AttributeBase.
   * @param {typeof import("./widget.js").Widget} widgetClass
   * @param {UPropName} [propId]
   * @param {string} [attrName]
   * @param {UPropValue} [defaultValue]
   * @param {boolean} [setAsAttribute]
   * @param {string} [valueChangedEventName]
   */
  constructor(widgetClass, propId, attrName, defaultValue, setAsAttribute, valueChangedEventName) {
    super(widgetClass);
    if (arguments.length > 1) {
      // Generate a unique private prop-id.
      this.propId = propId || Math.random().toString();
      if (attrName) {
        this.attrName = attrName;
      }
      this.defaultValue = defaultValue;
      this.setAsAttribute = setAsAttribute;
      this.valueChangedEventName = valueChangedEventName;
      this.registerSetter(widgetClass, this.propId, this);
      this.registerDefaultValue(widgetClass, this.propId, defaultValue);
      if (this.propId === "value") {
        // This setter maps the Uniface value property -> register getter.
        this.registerGetter(widgetClass, this.propId, this);
      }
    }
  }

  /**
   * Tells whether a value means 'not set'.
   * @param {UPropValue} value
   * @returns {boolean}
   */
  isEmptyValue(value) {
    return value === undefined || value === null || value === "";
  }

  /**
   * Updates an attribute of the specified element. Supports both standard HTML attributes
   * and custom user-defined attributes.
   * @param {HTMLElement} element
   * @param {any} attrValue
   */
  setHtmlAttribute(element, attrValue) {
    if (this.attrName) {
      const validatedAttributes = ["readonly", "type", "pattern", "min", "max", "minlength", "maxlength"];
      // First cast element to unknown, then to { value: string }, it is safe as we already check the value in element.
      if (validatedAttributes.includes(this.attrName) && (/** @type {{ value: string }} */ (/** @type {unknown} */ (element))).value !== "") {
        this.warn("refresh", `Property '${this.propId}' influences HTML5 validation rules and cannot be set if control-value is not ""`, "Ignored");
        return;
      }
      if (this.attrName === "innerText") {
        if (attrValue === undefined || attrValue === null) {
          element.innerText = "";
        } else {
          element.innerText = attrValue;
        }
      } else if (attrValue === undefined || attrValue === null) {
        if (this.setAsAttribute) {
          element.removeAttribute(this.attrName);
        } else {
          delete element[this.attrName];
          if (element.hasAttribute(this.attrName)) {
            // Some properties are also set as attributes internally by browsers.
            // These attributes are not removed when the property is deleted.
            // Check if the element has such an attribute and remove it.
            element.removeAttribute(this.attrName);
          }
        }
      } else {
        if (this.setAsAttribute) {
          element.setAttribute(this.attrName, attrValue);
        } else {
          element[this.attrName] = attrValue;
        }
      }
    }
  }

  /**
   * Refreshes the widget based on properties.
   * @param {Widget} widgetInstance
   */
  refresh(widgetInstance) {
    super.refresh(widgetInstance);
  }

  /**
   * Determines whether formatting should be applied, as decided by the shouldApplyFormatter(properties)
   * method of the widget class.
   * @param {Widget} widgetInstance - The widget instance containing the formatter configuration.
   * @returns {boolean} True if formatting should be applied, false otherwise.
   */
  useFormatting(widgetInstance) {
    // Only the Uniface "value" property is ever formatted; other attribute workers share the widget class.
    return this.propId === "value" && this.widgetClass.shouldApplyFormatter(widgetInstance.data);
  }

  /**
   * Retrieves the attribute value from the widget element and deformats it if a formatter is configured.
   * If a formatter's parse function is available and applicable, it converts the display value back to its raw format.
   * @param {Widget} widgetInstance - The widget instance containing the element and formatter configuration.
   * @returns {any} The raw attribute value (deformatted if applicable), or undefined if no attribute name is configured.
   */
  getValue(widgetInstance) {
    this.log("getValue", {
      "widgetInstance": widgetInstance.getTraceDescription(),
      "attrName": this.attrName
    });

    if (!this.attrName) {
      return;
    }

    const element = this.getElement(widgetInstance);
    const value = element[this.attrName];

    if (this.useFormatting(widgetInstance)) {
      // Deformat display value back to raw value before returning to Uniface.
      const formatterApi = widgetInstance?.data?.formatterApi;
      if (formatterApi && typeof formatterApi.parse === "function") {
        return formatterApi.parse(value);
      }
    }
    return value;
  }

  /**
   * Returns the value of the element in a formatted state.
   * This method is useful for retrieving the element's value after applying
   * any necessary formatting or transformation logic.
   * @param {Widget} widgetInstance
   * @returns {any}
   */
  getValueAsFormattedHTML(widgetInstance) {
    this.log("getValueAsFormattedHTML", {
      "widgetInstance": widgetInstance.getTraceDescription(),
      "attrName": this.attrName
    });
    let value = null;
    if (this.attrName) {
      let element = this.getElement(widgetInstance);
      value = element[this.attrName];
      return value;
    }
  }

  /**
   * Handles user interaction when the attribute value changes.
   * Determines whether to apply formatting based on configuration and triggers formatting if applicable.
   * @param {Event} _event - The change event from the element.
   * @param {Widget} widgetInstance - The widget instance containing the element and formatter configuration.
   */
  handleChange(_event, widgetInstance) {
    if (this.useFormatting(widgetInstance)) {
      const formatterApi = widgetInstance?.data?.formatterApi;
      if (formatterApi && typeof formatterApi.format === "function") {
        let element = this.getElement(widgetInstance);
        let value = null;
        if(this.attrName === "value") {
          value = element[this.attrName];
        }
        // onChange: locale short → wire → format → DIS display.
        value = this.formatValue(widgetInstance, formatterApi, formatterApi.parse(value));
        this.setHtmlAttribute(element, value);
      }
    }
  }

  /**
   * Creates event handler configuration for value change notifications.
   * Builds and returns an array containing a handler that will be invoked when the attribute value changes.
   * @param {Widget} widgetInstance - The widget instance containing the element to monitor.
   * @returns {Array<object>} An array containing a single event handler configuration object with element, event name, and handler.
   */
  getValueUpdaters(widgetInstance) {
    this.log("getValueUpdaters", { "widgetInstance": widgetInstance.getTraceDescription() });
    const updaters = [];
    updaters.push({
      "element": this.getElement(widgetInstance),
      "event_name": this.valueChangedEventName || "",
      "handler": (event) => {
        this.handleChange(event, widgetInstance);
      }
    });
    return updaters;
  }
}
