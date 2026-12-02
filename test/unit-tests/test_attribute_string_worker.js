/* global chai, describe, it, beforeEach, afterEach, sinon */

import { Widget } from "../../src/ux/framework/common/widget.js";
import { AttributeString } from "../../src/ux/framework/workers/attribute_string.js";

(function () {
  "use strict";

  const expect = chai.expect;
  const defaultShouldApplyFormatter = Widget.shouldApplyFormatter;

  function resetWidgetClass() {
    Widget.structure = {};
    Widget.subWidgets = {};
    Widget.subWidgetWorkers = [];
    Widget.defaultValues = {};
    Widget.setters = {};
    Widget.getters = {};
    Widget.triggers = {};
    Widget.shouldApplyFormatter = defaultShouldApplyFormatter;
  }

  function createWidgetInstance(data) {
    const inputElement = document.createElement("input");

    return {
      "data": data || {},
      "elements": {
        "widget": inputElement
      },
      "setProperties": function () {},
      "getTraceDescription": function () {
        return "AttributeStringWorkerTest";
      }
    };
  }

  function createFormatterApi() {
    return {
      "format": sinon.stub(),
      "parse": sinon.stub()
    };
  }

  describe("Test AttributeString worker", function () {
    let worker;

    beforeEach(function () {
      resetWidgetClass();
      Widget.shouldApplyFormatter = function () {
        return true;
      };
      worker = new AttributeString(Widget, "value", "value", "", false, undefined);
    });

    afterEach(function () {
      Widget.shouldApplyFormatter = defaultShouldApplyFormatter;
    });

    describe("constructor()", function () {

      it("should initialize and register setter/getter/default for value", function () {
        expect(worker.widgetClass).to.equal(Widget);
        expect(worker.propId).to.equal("value");
        expect(worker.attrName).to.equal("value");
        expect(Widget.defaultValues.value).to.equal("");
        expect(Widget.getters.value).to.equal(worker);
        expect(Widget.setters.value).to.include(worker);
      });

    });

    describe("refresh()", function () {

      it("should call format() with the data value", function () {
        const formatterApi = createFormatterApi();
        const widgetInstance = createWidgetInstance({
          "value": "123",
          "formatterApi": formatterApi
        });

        worker.refresh(widgetInstance);

        expect(formatterApi.format.calledOnce, "format() should be called once.").to.be.true;
        expect(formatterApi.format.calledWith("123"), "format() should be called with the raw value.").to.be.true;
      });

      it("should not call format() when formatterApi is missing", function () {
        const widgetInstance = createWidgetInstance({
          "value": "raw-value"
        });

        worker.refresh(widgetInstance);

        expect(widgetInstance.elements.widget.value, "The raw value should pass through without a formatter.").to.equal("raw-value");
      });

      it("should not call format() for a property other than value", function () {
        const sizeWorker = new AttributeString(Widget, "html:size", "size", "20", true);
        const formatterApi = createFormatterApi();
        const widgetInstance = createWidgetInstance({
          "html:size": "20",
          "formatterApi": formatterApi
        });

        sizeWorker.refresh(widgetInstance);

        expect(formatterApi.format.called, "format() should not be called for html:size.").to.be.false;
      });

      it("should not call format() when the widget class uses the default shouldApplyFormatter", function () {
        Widget.shouldApplyFormatter = defaultShouldApplyFormatter;
        const noFormatWorker = new AttributeString(Widget, "value", "value", "", false, undefined);
        const formatterApi = createFormatterApi();
        const widgetInstance = createWidgetInstance({
          "value": "Hello",
          "formatterApi": formatterApi
        });

        noFormatWorker.refresh(widgetInstance);

        expect(formatterApi.format.called, "format() should not be called.").to.be.false;
      });

      it("should not call format() when shouldApplyFormatter predicate returns false", function () {
        Widget.shouldApplyFormatter = function (data) {
          return data["html:type"] === "text";
        };
        const predicateWorker = new AttributeString(Widget, "value", "value", "", false, undefined);
        const formatterApi = createFormatterApi();
        const widgetInstance = createWidgetInstance({
          "value": "2026-01-01",
          "html:type": "date",
          "formatterApi": formatterApi
        });

        predicateWorker.refresh(widgetInstance);

        expect(formatterApi.format.called, "format() should not be called.").to.be.false;
      });

      it("should call format() when shouldApplyFormatter predicate returns true", function () {
        Widget.shouldApplyFormatter = function (data) {
          return data["html:type"] === "text";
        };
        const predicateWorker = new AttributeString(Widget, "value", "value", "", false, undefined);
        const formatterApi = createFormatterApi();
        const widgetInstance = createWidgetInstance({
          "value": "1234.56",
          "html:type": "text",
          "formatterApi": formatterApi
        });

        predicateWorker.refresh(widgetInstance);

        expect(formatterApi.format.calledOnce, "format() should be called once.").to.be.true;
        expect(formatterApi.format.calledWith("1234.56"), "format() should be called with the raw value.").to.be.true;
      });

    });

  });
})();
