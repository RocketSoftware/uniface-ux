/* global chai, describe, it, beforeEach, sinon, UNIFACE */

(function () {
  "use strict";

  const expect = chai.expect;

  /**
   * PlainText is registered in the bundle loaded by the test harness HTML page.
   * Using the registry avoids a direct source import that would pull in
   * the unresolvable bare specifier "@fluentui/web-components".
   */
  const PlainText = UNIFACE.ClassRegistry.get("UX.PlainText");


  /**
   * MockWidgetClass - mimics a widget class with static registries
   * that workers register into during construction.
   */
  class MockWidgetClass {
    static subWidgets = {};
    static subWidgetWorkers = [];
    static defaultValues = {};
    static setters = {};
    static getters = {};
    static triggers = {};
    static structure = { "childWorkers": [] };

    static getNode(node, propId) {
      return propId ? node[propId] : undefined;
    }

    static staticLog() {}
  }

  /** Resets MockWidgetClass static registries to pristine state. */
  function resetMockWidgetClass() {
    MockWidgetClass.subWidgets = {};
    MockWidgetClass.subWidgetWorkers = [];
    MockWidgetClass.defaultValues = {};
    MockWidgetClass.setters = {};
    MockWidgetClass.getters = {};
    MockWidgetClass.triggers = {};
  }

  /**
   * Creates a minimal mock widgetInstance that SlottedPlainTextFormat worker expects.
   */
  function createMockWidgetInstance(data = {}) {
    const widgetElement = document.createElement("span");

    const controlSpan = document.createElement("span");
    controlSpan.classList.add("u-control");
    widgetElement.appendChild(controlSpan);

    return {
      "data": data,
      "elements": { "widget": widgetElement },
      "setProperties": function () {},
      "getTraceDescription": function () {
        return "traceDescription";
      }
    };
  }

  function createFormatterApi() {
    return {
      "format": sinon.stub(),
      "parse": sinon.stub()
    };
  }

  describe("PlainText", function () {

    beforeEach(function () {
      resetMockWidgetClass();
    });

    describe("SlottedPlainTextFormat refresh()", function () {
      let worker;

      beforeEach(function () {
        worker = new PlainText.SlottedPlainTextFormat(MockWidgetClass, "span", "u-control", ".u-control");
      });

      it("should call setTextAsPlaintextFormat()", function () {
        const spy = sinon.spy(worker, "setTextAsPlaintextFormat");
        const instance = createMockWidgetInstance({
          "value": "hello",
          "plaintext-format": "first-line"
        });

        worker.refresh(instance);

        expect(spy.calledOnce, "setTextAsPlaintextFormat() should be called once.").to.be.true;
        spy.restore();
      });

    });

    describe("SlottedPlainTextFormat setTextAsPlaintextFormat()", function () {
      let worker;

      beforeEach(function () {
        worker = new PlainText.SlottedPlainTextFormat(MockWidgetClass, "span", "u-control", ".u-control");
      });

      it("should call format() when formatterApi is present", function () {
        const formatterApi = createFormatterApi();
        formatterApi.format.returns("formatted");
        const instance = createMockWidgetInstance({
          "value": "hello",
          "plaintext-format": "first-line",
          "formatterApi": formatterApi
        });

        worker.setTextAsPlaintextFormat(instance);

        expect(formatterApi.format.calledOnce, "format() should be called once.").to.be.true;
      });

      it("should call format() with the data value", function () {
        const formatterApi = createFormatterApi();
        formatterApi.format.returns("formatted");
        const instance = createMockWidgetInstance({
          "value": "hello",
          "plaintext-format": "first-line",
          "formatterApi": formatterApi
        });

        worker.setTextAsPlaintextFormat(instance);

        expect(formatterApi.format.calledWith("hello"), "format() should be called with the raw value.").to.be.true;
      });

      it("should pass through the raw value when formatterApi is missing", function () {
        const spy = sinon.spy(worker, "formatValue");
        const instance = createMockWidgetInstance({
          "value": "raw",
          "plaintext-format": "first-line"
        });

        worker.setTextAsPlaintextFormat(instance);

        expect(spy.calledOnce, "formatValue() should handle a missing formatterApi.").to.be.true;
        spy.restore();
      });

    });

    describe("SlottedPlainTextFormat getValue()", function () {
      let worker;

      beforeEach(function () {
        worker = new PlainText.SlottedPlainTextFormat(MockWidgetClass, "span", "u-control", ".u-control");
      });

      it("should not call parse() even when formatterApi is present", function () {
        const formatterApi = createFormatterApi();
        const instance = createMockWidgetInstance({
          "value": "hello",
          "plaintext-format": "first-line",
          "formatterApi": formatterApi
        });

        worker.getValue(instance);

        expect(formatterApi.parse.called, "parse() should not be called.").to.be.false;
      });

    });

  });
})();
