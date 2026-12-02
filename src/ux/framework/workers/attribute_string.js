// @ts-check

/**
 * @typedef {import("../common/widget.js").Widget} Widget
 */

import { AttributeBase } from "../common/attribute_base.js";

/**
 * AttributeString is a specialized worker that extends AttributeBase.
 * It is designed to handle and update string-based attribute values on HTML elements.
 * @exports
 * @class AttributeString
 * @extends AttributeBase
 */
export class AttributeString extends AttributeBase {

  /**
   * Refreshes the widget based on properties.
   * Updates the HTML attribute with the current value, applying formatting if configured.
   * @param {Widget} widgetInstance - The widget instance containing the element and data.
   */
  refresh(widgetInstance) {
    this.log("refresh", {
      "widgetInstance": widgetInstance.getTraceDescription(),
      "attrName": this.attrName
    });
    super.refresh(widgetInstance);

    const element = this.getElement(widgetInstance);
    let value = this.getNode(widgetInstance.data, this.propId);

    // Apply formatting if enabled for this widget/property.
    if (this.useFormatting(widgetInstance)) {
      const formatterApi = widgetInstance?.data?.formatterApi;
      value = this.formatValue(widgetInstance, formatterApi, value);
    }

    this.setHtmlAttribute(element, value);
  }

}
