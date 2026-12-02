// @ts-check
import { Widget } from "../framework/common/widget.js";
import { Element } from "../framework/workers/element.js";
import { AttributeString } from "../framework/workers/attribute_string.js";
import { AttributeSlot } from "../framework/workers/attribute_slot.js";
import { AttributeBoolean } from "../framework/workers/attribute_boolean.js";
import { PropertyFilter } from "../framework/workers/property_filter.js";
import { ElementIconText } from "../framework/workers/element_icon_text.js";
import { ElementError } from "../framework/workers/element_error.js";
import { StyleClassManager } from "../framework/workers/style_class_manager.js";

/**
 * PlaintText Widget
 * @export
 * @class PlainText
 * @extends {Widget}
 */
export class PlainText extends Widget {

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

  /**
   * Private Worker: It renders the widget value as formatted plain text or HTML inside a slotted element.
   * Supports multiple formats including valrep, first-line, multi-line, single-line, and paragraph modes.
   * @export
   * @class SlottedPlainTextFormat
   * @extends {Element}
   */

  static SlottedPlainTextFormat = class extends Element {

    /**
     * Creates an instance of SlottedPlainTextFormat.
     * @param {typeof Widget} widgetClass
     * @param {string} tagName
     * @param {string} styleClass
     * @param {string} elementQuerySelector
     */
    constructor(widgetClass, tagName, styleClass, elementQuerySelector) {
      super(widgetClass, tagName, styleClass, elementQuerySelector);

      this.registerSetter(widgetClass, "valrep", this);
      this.registerDefaultValue(widgetClass, "valrep", []);

      this.registerSetter(widgetClass, "plaintext-format", this);
      this.registerDefaultValue(widgetClass, "plaintext-format", "first-line");

      this.registerSetter(widgetClass, "value", this);
      this.registerGetter(widgetClass, "value", this);

      this.registerDefaultValue(widgetClass, "value", "");
    }

    /**
     * Returns error message if display-format is valrep based.
     */
    getFormatErrorText(widgetInstance) {
      const plainTextFormat = this.getNode(widgetInstance.data, "plaintext-format");
      switch (plainTextFormat) {
        case "valrep-text":
        case "valrep-html":
        case "value-only":
        case "representation-only":
          return PlainText.formatErrorMessage;
        default:
          return "";
      }
    }

    /**
     * Formats and renders the widget value as plain text or HTML based on the plaintext-format setting.
     * @param {Widget} widgetInstance - The widget instance containing data and elements
     */
    setTextAsPlaintextFormat(widgetInstance) {
      let value = this.getNode(widgetInstance.data, "value");
      const valrep = this.getNode(widgetInstance.data, "valrep");
      const plainTextFormat = this.getNode(widgetInstance.data, "plaintext-format");
      const element = this.getElement(widgetInstance);
      element.innerHTML = "";

      // Convert to string if not already, but keep original value type for valrep matching.
      value = typeof value !== "string" ? value?.toString() : value;
      const matchedValrepObj = valrep?.find((valrepObj) => valrepObj.value === value);

      // Normalize empty/falsy values to empty string.
      if (!value) {
        value = "";
      }

      // Apply value formatting before plaintext-format rendering.
      let formatterApi = widgetInstance?.data?.formatterApi;
      value = this.formatValue(widgetInstance, formatterApi, value);
      // If formatting failed, display the (unformatted) value as plain text and exit
      // without further validation or format-based rendering logic.
      if (this.toBoolean(this.getNode(widgetInstance.data, "format-error"))) {
        this.renderInvalidPlainTextFormat(plainTextFormat, value, element);
        return;
      }

      // Handle format errors.
      if (valrep && !matchedValrepObj) {
        const text = this.getFormatErrorText(widgetInstance);
        if (text) {
          this.setErrorProperties(widgetInstance, "format-error", text);
          // Render invalid value based on format.
          this.renderInvalidPlainTextFormat(plainTextFormat, value, element);
          return;
        }
      }

      // Clear any previous format errors.
      this.setErrorProperties(widgetInstance, "format-error");

      // Render valid value based on format.
      this.renderValidPlainTextFormat(plainTextFormat, matchedValrepObj, value, element);
    }

    /**
     * Renders the control element for valid values based on plaintext format.
     * @param {string} plainTextFormat - The format type.
     * @param {object|null} matchedValrepObj - The matched valrep object.
     * @param {string} value - The value to display.
     * @param {HTMLElement} element - The control element.
     */
    renderValidPlainTextFormat(plainTextFormat, matchedValrepObj, value, element) {
      switch (plainTextFormat) {
        case "valrep-html":
          this.createValrepHtmlElement(matchedValrepObj, value, element);
          break;
        case "valrep-text":
          this.createTextElement(`${matchedValrepObj.representation} (${value})`, element);
          break;
        case "representation-only":
          this.createRepElement(matchedValrepObj, element);
          break;
        case "value-only":
          this.createTextElement(matchedValrepObj.value, element);
          break;
        case "multi-line":
          this.createMultiLineElement(value, element);
          break;
        case "multi-paragraphs":
          this.createMultiParagraphsElement(value, element);
          break;
        case "single-line":
          this.createTextElement(value.replaceAll(/\n/g, " ") || value, element);
          break;
        default: // "first-line" or any other case.
          this.createTextElement(value.split?.("\n", 2)[0] + (value.includes("\n") ? "..." : ""), element);
          break;
      }
    }

    /**
     * Renders the control element for invalid values (format errors) based on plaintext format.
     * @param {string} plainTextFormat - The format type.
     * @param {string} value - The invalid value to display.
     * @param {HTMLElement} element - The control element.
     */
    renderInvalidPlainTextFormat(plainTextFormat, value, element) {
      switch (plainTextFormat) {
        case "representation-only":
          this.createTextElement("", element);
          break;
        case "valrep-text":
          this.createTextElement(`(${value})`, element);
          break;
        case "valrep-html":
          this.createValueSpan(value, element);
          break;
        default:
          this.createTextElement(value, element);
          break;
      }
    }

    /**
     * Create DOM element for 'valrep-html'.
     * @param {object} matchedValrepObj
     * @param {string} value
     * @param {HTMLElement} element
     */
    createValrepHtmlElement(matchedValrepObj, value, element) {
      this.createRepElement(matchedValrepObj, element);
      element.appendChild(document.createTextNode(" ")); // Add space between the spans.
      this.createValueSpan(value, element);
    }

    /**
     * Create DOM element for rep html element.
     * @param {object} matchedValrepObj
     * @param {HTMLElement} element
     */
    createRepElement(matchedValrepObj, element) {
      const repSpan = document.createElement("span");
      repSpan.className = "u-valrep-representation";
      repSpan.innerHTML = matchedValrepObj.representation;
      element.appendChild(repSpan);
    }

    /**
     * Create span HTML element for value.
     * @param {string} value
     * @param {HTMLElement} element
     */
    createValueSpan(value, element) {
      const valueSpan = document.createElement("span");
      // The 'u-value' class applies italic styling and wraps the value in parentheses.
      valueSpan.className = "u-valrep-value u-value";
      valueSpan.textContent = value;
      element.appendChild(valueSpan);
    }

    /**
     * Create a text node element.
     * @param {string} text
     * @param {HTMLElement} element
     */
    createTextElement(text, element) {
      element.textContent = text;
    }

    /**
     * Create a DOM structure for multi-paragraphs.
     * @param {string} value
     * @param {HTMLElement} element
     */
    createMultiParagraphsElement(value, element) {
      const paragraphs = value?.split(/\n/) || [];

      paragraphs.forEach((line) => {
        const paragraph = document.createElement("p");
        paragraph.className = "u-paragraph";
        paragraph.textContent = line;
        element.appendChild(paragraph);
      });
    }

    /**
     * Create a DOM structure for multi-line.
     * @param {string} value
     * @param {HTMLElement} element
     */
    createMultiLineElement(value, element) {
      const lines = (value ?? "").split(/\r?\n/);
      // Clear existing content.
      element.textContent = "";

      lines.forEach((line, index) => {
        element.appendChild(document.createTextNode(line));
        if (index < lines.length - 1) {
          element.appendChild(document.createElement("br"));
        }
      });
    }

    refresh(widgetInstance) {
      this.setTextAsPlaintextFormat(widgetInstance);
    }

    /**
     * Returns the raw internal value without calling parse(),
     * because PlainText is a display-only widget — it never accepts user input
     * that would need to be parsed back into an internal representation.
     * @param {Widget} widgetInstance - The widget instance containing data and elements.
     * @returns {string} The raw unformatted value from the widget data (no parse applied).
     */
    getValue(widgetInstance) {
      this.log("getValue", { "widgetInstance": widgetInstance.getTraceDescription() });
      let text = this.getNode(widgetInstance.data, "value");
      return text;
    }

    getValueUpdaters(widgetInstance) {
      this.log("getValueUpdaters", { "widgetInstance": widgetInstance.getTraceDescription() });
      return;
    }
  };

  /**
   * Widget definition.
   */
  // prettier-ignore
  static structure = new Element(this, "span", "", "", [
    new StyleClassManager(this, ["u-plain-text"]),
    new AttributeString(this, "html:title", "title", undefined),
    new AttributeBoolean(this, "html:hidden", "hidden", false),
    new AttributeSlot(this),
    new PropertyFilter(this, "html:maxlength"),
    new PropertyFilter(this, "html:minlength"),
    new PropertyFilter(this, "html:readonly"),
    new ElementIconText(this, "span", "u-label-text", ".u-label-text", "", "label-text"),
    new ElementIconText(this, "span", "u-prefix", ".u-prefix", "", "prefix-text", "", "prefix-icon", ""),
    new this.SlottedPlainTextFormat(this, "span", "u-control", ".u-control"),
    new ElementError(this, "span", "u-error-icon", ".u-error-icon", ""),
    new ElementIconText(this, "span", "u-suffix", ".u-suffix", "", "suffix-text", "", "suffix-icon", "")
  ]);

  /**
   * Returns an array of property ids that affect the formatted value.
   * @returns {Array<string>}
   */
  static getValueFormattedSetters() {
    return [
      "value",
      "valrep",
      "error",
      "error-message",
      "plaintext-format",
      "prefix-icon",
      "suffix-icon",
      "prefix-text",
      "suffix-text"
    ];
  }

  /**
   * Returns true if display format is related to valrep.
   * @param {string} displayFormat
   * @returns {boolean}
   */
  static isValrepRelatedDisplayProperty(displayFormat) {
    switch (displayFormat) {
      case "valrep-html":
      case "valrep-text":
      case "representation-only":
      case "value-only":
        return true;
    }
    return false;
  }

  /**
   * Returns true if display format is related to text.
   * @param {string} displayFormat
   * @returns {boolean}
   */
  static isTextRelatedDisplayProperty(displayFormat) {
    switch (displayFormat) {
      case "multi-paragraphs":
      case "multi-line":
      case "single-line":
      case "first-line":
        return true;
    }
    return false;
  }

  /**
   * Returns the value as format-object.
   * @param {string} displayFormat
   * @param {object} valrepItem
   * @returns {UValueFormatting}
   */
  static formatValrepItem(displayFormat, valrepItem) {
    const formattedValue = {};

    switch (displayFormat) {
      case "valrep-html":
        formattedValue.primaryHtmlText = valrepItem.representation;
        formattedValue.secondaryPlainText = valrepItem.value;
        break;
      case "valrep-text":
        formattedValue.primaryPlainText = valrepItem.representation;
        formattedValue.secondaryPlainText = valrepItem.value;
        break;
      case "representation-only":
        formattedValue.primaryHtmlText = valrepItem.representation;
        break;
      case "value-only":
        formattedValue.primaryPlainText = valrepItem.value;
        break;
    }

    return formattedValue;
  }

  /**
   * Returns the value as format-object.
   * @param {string} displayFormat
   * @param {any} value
   * @returns {UValueFormatting}
   */
  static formatText(displayFormat, value) {
    const formattedValue = {};

    switch (displayFormat) {
      case "multi-paragraphs":
      case "multi-line":
        break;
      case "single-line":
        if (value?.replaceAll) {
          value = value.replaceAll(/\n/g, " ");
        }
        break;
      case "first-line":
      default:
        if (value?.split) {
          let arr = value.split("\n", 2);
          if (arr.length > 1) {
            value = `${arr[0]}...`;
          }
        }
        break;
    }

    formattedValue.primaryPlainText = value;
    return formattedValue;
  }

  /**
   * Returns the value as format-object.
   * @param {UData} properties
   * @returns {UValueFormatting}
   */
  static getValueFormatted(properties) {

    /** @type {UValueFormatting} */
    let formattedValue = {};
    const displayFormat = this.getNode(properties, "plaintext-format") || this.getNode(this.defaultValues, "plaintext-format");
    let value = this.getNode(properties, "value") || this.getNode(this.defaultValues, "value");

    const valrep = this.getNode(properties, "valrep") || this.getNode(this.defaultValues, "valrep");
    const valrepItem = this.getValrepItem(valrep, value);

    if (this.toBoolean(this.getNode(properties, "error"))) {
      formattedValue.errorMessage = this.getNode(properties, "error-message");
    }

    if (this.isValrepRelatedDisplayProperty(displayFormat) && valrepItem) {
      formattedValue = this.formatValrepItem(displayFormat, valrepItem);
    } else if (this.isTextRelatedDisplayProperty(displayFormat)) {
      formattedValue = this.formatText(displayFormat, value);
    } else {
      formattedValue.primaryPlainText = "ERROR";
      formattedValue.secondaryPlainText = value;
      formattedValue.errorMessage = this.formatErrorMessage;
    }

    formattedValue.prefixIcon = this.getNode(properties, "prefix-icon");
    if (!formattedValue.prefixIcon) {
      formattedValue.prefixText = this.getNode(properties, "prefix-text");
    }
    formattedValue.suffixIcon = this.getNode(properties, "suffix-icon");
    if (!formattedValue.suffixIcon) {
      formattedValue.suffixText = this.getNode(properties, "suffix-text");
    }
    this.staticLog("getValueFormatted", formattedValue);
    return formattedValue;
  }
}
