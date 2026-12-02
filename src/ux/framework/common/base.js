// @ts-check

/**
 * @typedef {import("./widget.js").Widget} Widget
 * @typedef {import("./worker_base.js").WorkerBase} WorkerBase
 */

/**
 * UX Widget generic helper functions.
 * @export
 * @class Base
 */
export class Base {

  static formatErrorMessage = "ERROR: Internal value cannot be represented by control. Either correct value or contact your system administrator.";

  constructor() { }

  /**
   * This method registers the worker that Uniface calls to update the widget caused by a property change.
   * Per property, one worker needs to be registered.
   * dataInit() and dataUpdate() call this worker (via setProperties()) to make the widget react to the property change.
   * @param {typeof import("./widget.js").Widget} widgetClass - Specifies the widget-class for which the worker will be registered.
   * @param {UPropName} propId - Specifies the property-id for which the worker will be registered.
   * @param {WorkerBase} worker - Specifies the worker.
   */
  registerSetter(widgetClass, propId, worker) {
    widgetClass.setters[propId] = widgetClass.setters[propId] ?? [];
    widgetClass.setters[propId].push(worker);
  }

  /**
   * This method registers the worker that Uniface calls to get information about getting the value of a property value.
   * Per property, one worker needs to be registered. Currently, only the 'value' property can be registered.
   * onConnect() calls the worker to get the updater information, which describes the events fired when the value has been changed.
   * getValue() calls this worker to get the value of the 'field' property.
   * @param {typeof import("./widget.js").Widget} widgetClass - Specifies the widget-class for which the worker will be registered.
   * @param {UPropName} propId - Specifies the property-id for which the worker will be registered.
   * @param {WorkerBase} worker - Specifies the worker.
   */
  registerGetter(widgetClass, propId, worker) {
    widgetClass.getters[propId] = worker;
  }

  /**
   * This method registers a default value for a property.
   * Per property, one default value needs to be registered.
   * dataInit() uses the set of default values to reinitialize the widget for reuse.
   * @param {typeof import("./widget.js").Widget} widgetClass - Specifies the widget-class for which the default value will be registered.
   * @param {UPropName} propId - Specifies the property-id for which the default value will be registered.
   * @param {UPropValue} defaultValue - Specifies the default value.
   */
  registerDefaultValue(widgetClass, propId, defaultValue) {
    widgetClass.defaultValues[propId] = defaultValue;
  }

  /**
   * This method registers the worker that Uniface calls to get a trigger-mapping.
   * Per trigger-mapping, one worker needs to be registered.
   * mapTrigger() calls this worker to get the trigger-mapping.
   * @param {typeof import("./widget.js").Widget} widgetClass - Specifies the widget-class for which the worker will be registered.
   * @param {string} triggerName - Specifies the trigger-name for which the worker will be registered.
   * @param {WorkerBase} worker - Specifies the worker.
   */
  registerTrigger(widgetClass, triggerName, worker) {
    widgetClass.triggers[triggerName] = worker;
  }

  /**
   * This method registers static sub-widget information.
   * Static sub-widgets are defined as part of widget structure.
   * Static sub-widgets are added to the widget instance at runtime.
   * The UXWF deals with sub-widgets transparently, like generate their layouts, instantiate them, invoke their onConnect
   * get their value, map their triggers, update their properties, etc.
   * @param {typeof import("./widget.js").Widget} widgetClass
   * @param {string} subWidgetId
   * @param {typeof import("./widget.js").Widget} subWidgetClass
   * @param {string} subWidgetStyleClass
   * @param {Array<string>} subWidgetTriggers
   * @param {Array<string>} subWidgetDelegatedProperties
   */
  registerSubWidget(widgetClass, subWidgetId, subWidgetClass, subWidgetStyleClass, subWidgetTriggers, subWidgetDelegatedProperties) {
    widgetClass.subWidgets[subWidgetId] = {
      "class": subWidgetClass,
      "styleClass": subWidgetStyleClass,
      "triggers": subWidgetTriggers,
      "delegatedProperties": subWidgetDelegatedProperties
    };
  }

  /**
   * This method registers the worker that Uniface calls to handle dynamic sub-widgets.
   * Dynamic sub-widgets are added to the widget at runtime based on object definitions.
   * Each worker generates sub-widgets based on a unique algorithm.
   * Uniface iterates through all registered workers and adds their sub-widgets to the widget object at runtime.
   * The UXWF deals with sub-widgets transparently, like generate their layouts, instantiate them, invoke their onConnect
   * get their value, map their triggers, update their properties, etc.
   * @param {typeof import("./widget.js").Widget} widgetClass - Specifies the widget-class for which the worker will be registered.
   * @param {WorkerBase} worker - Specifies the worker.
   */
  registerSubWidgetWorker(widgetClass, worker) {
    widgetClass.subWidgetWorkers.push(worker);
  }

  /**
   * Looks up the node within node as specified by propId.
   * @param {UData} node
   * @param {UPropName} propId
   * @returns {object}
   */
  getNode(node, propId) {
    return Base.getNode(node, propId);
  }

  /**
   * Looks up the node within node as specified by propId.
   * @param {UData} node
   * @param {UPropName} propId
   * @returns {object}
   */
  static getNode(node, propId) {
    return propId ? node[propId] : undefined;
  }

  /**
   * Convert Uniface property values into JS Boolean.
   * @param {string | boolean | number} value
   * @returns {boolean}
   */
  toBoolean(value) {
    return Base.toBoolean(value);
  }

  /**
   * Convert Uniface property values into JS Boolean.
   * @param {string | boolean | number} value
   * @returns {boolean}
   */
  static toBoolean(value) {
    let result = false;
    switch (typeof value) {
      case "boolean":
        result = value;
        break;
      case "string":
        value = value.toUpperCase();
        if (value.substring(0, 1) === "1" || value.substring(0, 1) === "T" || value.substring(0, 1) === "Y" || value.substring(0, 1) === "J") {
          result = true;
        }
        break;
      case "number":
        if (value) {
          result = true;
        }
    }
    return result;
  }

  /**
   * Convert Uniface field value to JS Boolean.
   * @param {any} value
   * @returns {boolean}
   * @throws {string} - Conversion failure.
   */
  fieldValueToBoolean(value) {
    return Base.fieldValueToBoolean(value);
  }

  /**
   * Convert Uniface field value to JS Boolean.
   * @param {any} value
   * @returns {boolean}
   * @throws {string} - Conversion failure.
   */
  static fieldValueToBoolean(value) {
    let type = typeof value;
    switch (type) {
      case "boolean":
        return value;
      case "string":
        value = value.toLowerCase();
        if (["1", "t", "true", "on", "yes"].includes(value)) {
          return true;
        }
        if (["0", "f", "false", "off", "no"].includes(value)) {
          return false;
        }
        break;
      case "number":
        if (value === 1) {
          return true;
        }
        if (value === 0) {
          return false;
        }
        break;
    }
    throw this.formatErrorMessage;
  }

  /**
   * Formats a value using the provided formatter API and updates error properties on the widget.
   * @param {Widget} widgetInstance - The widget instance to update with error properties.
   * @param {{ format?: (value: any) => any } | null | undefined} formatterApi - The optional formatter API.
   * @param {any} value - The value to format.
   * @returns {any} The formatted value, or the original value if an error occurs during formatting.
   */
  formatValue(widgetInstance, formatterApi, value) {
    try {
      if (!formatterApi || typeof formatterApi.format !== "function") {
        this.setErrorProperties(widgetInstance, "format-error");
        return value;
      }
      const formattedValue = formatterApi.format(value);
      // On SUCCESS: clear previous error
      this.setErrorProperties(widgetInstance, "format-error");
      return formattedValue;
    } catch {
      // On FAILURE: set the error message
      this.setErrorProperties(widgetInstance, "format-error", Base.formatErrorMessage);
      return value;
    }
  }

  /**
   * Returns the valrep-item for the provided value
   * @param {Array<object>} valrep
   * @param {any} value
   * @returns {object}
   */
  static getValrepItem(valrep, value) {
    if (Array.isArray(valrep)) {
      for (let i = 0; i < valrep.length; i++) {
        if (valrep[i].value === value) {
          return valrep[i];
        }
      }
    }
    return null;
  }

  /**
   * Converts a string format valrep into [{"value": "representation"},....] format.
   * @param {string} valrep - The valrep string to be formatted.
   * @returns {Array<object>} An array of objects with "value" and "representation" properties.
   */
  getFormattedValrep(valrep) {
    return Base.getFormattedValrep(valrep);
  }

  /**
   * Converts a string format valrep into [{"value": "representation"},....] format.
   * @param {string} valrep - The valrep string to be formatted.
   * @returns {Array<object>} An array of objects with "value" and "representation" properties.
   */
  static getFormattedValrep(valrep) {
    let formattedValrep = [];
    valrep.split("").forEach((keyVal) => {
      // Split each key-value pair by "="
      let [key, val] = keyVal.split("=");
      // Push an object with "value" and "representation" properties to the formattedValrep array.
      formattedValrep.push({
        "value": key,
        "representation": val
      });
    });
    return formattedValrep;
  }

  /**
   * Calls an objectDefinition function, as specified by the instruction string, and returns the result of that function call.
   * Returns a error message if the instruction is of an incorrect format or the requested function does not exist.
   * @param {UObjectDefinition} objectDefinition
   * @param {string} instruction  ; Instruction string of syntax: "function({arg1{,arg2{...,argN}}})"
   * @returns {*}
   * @memberof Base
   */
  objectDefinitionFunctionCall(objectDefinition, instruction) {
    // Check whether instruction is a proper function call: func(), func(a), or func(a,b,c).
    if (/^\w+\([\w\s-:,]*\)$/.test(instruction)) {
      const funcName = instruction.split("(")[0];
      const args = instruction.split("(")[1].split(")")[0].split(",");
      switch (funcName) {
        case "getType":
          return objectDefinition.getType();
        case "getName":
          return objectDefinition.getName();
        case "getShortName":
          return objectDefinition.getShortName();
        case "getProperty":
          return objectDefinition.getProperty(args[0]);
        case "getWidgetClass":
          return objectDefinition.getWidgetClass();
        case "getCollectionWidgetClass":
          return objectDefinition.getCollectionWidgetClass();
        case "getOccurrenceWidgetClass":
          return objectDefinition.getOccurrenceWidgetClass();
        default:
          return `Unknown function detected (${funcName}). Allowed: getType(), getName(), getShortName(), getProperty(propId), getWidgetClass(), getCollectionWidgetClass(), getOccurrenceWidgetClass()`;
      }
    } else {
      return `Invalid instruction detected (${instruction}). Expected: func(), func(a), func(a,b), ...`;
    }
  }

  substituteInstructions(objectDefinition, string) {
    return string.replaceAll(/{{(.*?)}}/gi, (instruction) => {
      instruction = instruction.substring(2, instruction.length - 2);
      return this.objectDefinitionFunctionCall(objectDefinition, instruction);
    });
  }

  /**
   * Formatting valrep element with representation and value.
   * u-valrep-value - this class is used for querying the value element in both valrep and val display formats.
   * u-value - this class is specific to valrep format and is used to style the value section.
   * u-valrep-representation - this class is used both as a query-selector and for styling the representation section.
   * @param {string} displayFormat
   * @param {string | null} value
   * @param {string} representation
   * @returns {HTMLElement | DocumentFragment}
   */
  getFormattedValrepItemAsHTML(displayFormat, value, representation) {
    const valrepRepElement = document.createElement("span");
    valrepRepElement.className = "u-valrep-representation";
    valrepRepElement.innerHTML = representation;
    const valrepValueElement = document.createElement("span");
    valrepValueElement.className = "u-valrep-value";
    valrepValueElement.textContent = value ? value : "null";
    switch (displayFormat) {
      case "valrep":
        const fragmentElement = document.createDocumentFragment();
        fragmentElement.appendChild(valrepRepElement);
        valrepValueElement.classList.add("u-value");
        fragmentElement.appendChild(valrepValueElement);
        return fragmentElement;
      case "val":
        return valrepValueElement;
      case "rep":
      default:
        return valrepRepElement;
    }
  }

  /**
   * Warning log function.
   * @param {string} functionName
   * @param {string} message
   * @param {string} consequence
   */
  warn(functionName, message, consequence) {
    console.warn(`${this.constructor.name}.${functionName}: ${message} - ${consequence}.`);
  }

  /**
   * Error log function.
   * @param {string} functionName
   * @param {string} message
   * @param {string} consequence
   */
  error(functionName, message, consequence) {
    console.error(`${this.constructor.name}.${functionName}: ${message} - ${consequence}.`);
  }

  /**
   * Extracts sub-widget data from the original data object and removes the corresponding
   * properties from original data object.
   * @param {UData} data - The source object containing properties to extract.
   * @param {string} subWidgetPropPrefix - Sub-widget property prefix.
   * @param {object} subWidgetDefinition - subWidget definitions registered by the widget class.
   * @returns {UData | undefined} An object containing the extracted sub-widget data, or `undefined` if no data is found.
   */
  extractSubWidgetData(data, subWidgetPropPrefix, subWidgetDefinition) {
    let subWidgetData;
    let subWidgetDelegatedProperties = subWidgetDefinition?.delegatedProperties;
    for (let property in data) {
      if (property.startsWith(`${subWidgetPropPrefix}:`)) {
        const key = property.substring(subWidgetPropPrefix.length + 1);
        if (key) {
          subWidgetData = subWidgetData || {};
          if (key === "valrep") {
            subWidgetData[key] = this.getFormattedValrep(data[property]);
          } else {
            subWidgetData[key] = data[property];
          }
          // Remove the property from the original data to avoid duplication.
          delete data[property];
        }
      }
    }
    // Iterate over each delegated property and add matching delegated property to subWidgetData.
    subWidgetDelegatedProperties?.forEach((property) => {
      // Check if the data object has the property.
      if (data.hasOwnProperty(property)) {
        subWidgetData = subWidgetData || {};
        // Add the property to subWidgetData.
        subWidgetData[property] = data[property];
      }
    });
    return subWidgetData;
  }

  /**
   * Extracts sub-widget property names from the original property names set and removes the corresponding
   * property names from original property names set.
   * @param {UPropertyNames} propertyNames - The source set containing property names to extract.
   * @param {string} subWidgetPropPrefix - Sub-widget property prefix.
   * @returns {UPropertyNames | undefined} A set of extracted sub-widget property names, or `undefined` if no property names are found.
   */
  extractSubWidgetPropertyNames(propertyNames, subWidgetPropPrefix) {
    let subWidgetPropertyNames;
    propertyNames.forEach((propertyName) => {
      if (propertyName.startsWith(`${subWidgetPropPrefix}:`)) {
        const key = propertyName.substring(subWidgetPropPrefix.length + 1);
        if (key) {
          subWidgetPropertyNames = subWidgetPropertyNames || new Set();
          subWidgetPropertyNames.add(key);
          // Remove the property names from the original set to avoid duplication.
          propertyNames.delete(propertyName);
        }
      }
    });
    return subWidgetPropertyNames;
  }

  /**
   * Removes all classes from the given element that start with "ms-Icon".
   * @param {HTMLElement} element - The DOM element from which the classes that start with "ms-Icon" will be removed.
   */
  deleteIconClasses(element) {
    Array.from(element.classList).forEach((key) => {
      if (key.startsWith("ms-Icon")) {
        element.classList.remove(key);
      }
    });
  }

  /**
   * Sets error related properties.
   * @param {import("./widget.js").Widget} widgetInstance
   * @param {string} errorType
   * @param {string} errorMessage
   */
  setErrorProperties(widgetInstance, errorType = "error", errorMessage = "") {
    const isSettingError = errorMessage !== "";
    widgetInstance.setProperties({
      [errorType]: isSettingError,
      [`${errorType}-message`]: isSettingError ? errorMessage : ""
    });
  }
}
