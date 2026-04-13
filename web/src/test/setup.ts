import "@testing-library/jest-dom/vitest";
import { PrimeReactProvider } from "primereact/api";
import { render } from "@testing-library/react";
import { createElement, type ReactElement } from "react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { I18nProvider } from "../i18n/provider";

export * from "@testing-library/react";

afterEach(() => {
  window.localStorage.clear();
});

beforeAll(() => {
  if (typeof document.elementFromPoint !== "function") {
    Object.defineProperty(document, "elementFromPoint", {
      configurable: true,
      value: () => document.body
    });
  }

  if (typeof HTMLElement.prototype.getClientRects !== "function") {
    Object.defineProperty(HTMLElement.prototype, "getClientRects", {
      configurable: true,
      value() {
        return createMockClientRects();
      }
    });
  }

  if (typeof Range !== "undefined") {
    if (typeof Range.prototype.getClientRects !== "function") {
      Object.defineProperty(Range.prototype, "getClientRects", {
        configurable: true,
        value() {
          return createMockClientRects();
        }
      });
    }

    if (typeof Range.prototype.getBoundingClientRect !== "function") {
      Object.defineProperty(Range.prototype, "getBoundingClientRect", {
        configurable: true,
        value() {
          return createMockRect();
        }
      });
    }
  }

  if (typeof HTMLElement.prototype.scrollIntoView !== "function") {
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: () => undefined
    });
  }
});

afterAll(() => {
  window.localStorage.clear();
});

function createMockRect() {
  return {
    bottom: 0,
    height: 0,
    left: 0,
    right: 0,
    top: 0,
    width: 0,
    x: 0,
    y: 0,
    toJSON() {
      return {};
    }
  };
}

function createMockClientRects() {
  return {
    item: () => null,
    length: 1,
    [Symbol.iterator]: function* iterator() {
      yield this[0];
    },
    0: createMockRect()
  };
}

export function renderWithPrime(ui: ReactElement) {
  const providerProps = { value: { unstyled: true, ripple: false } };
  const wrapped = createElement(PrimeReactProvider, providerProps, createElement(I18nProvider, null, ui));
  const result = render(wrapped);

  return {
    ...result,
    rerender(nextUi: ReactElement) {
      result.rerender(createElement(PrimeReactProvider, providerProps, createElement(I18nProvider, null, nextUi)));
    }
  };
}
