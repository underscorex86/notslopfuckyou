'use strict';

/**
 * Tiny method + path router with `:param` segments.
 *
 * Routes are matched in registration order. Static assets are handled
 * separately by StaticFileHandler after the router reports no match.
 */
class Router {
  constructor() {
    this._routes = [];
  }

  add(method, pattern, handler) {
    this._routes.push({
      method: method.toUpperCase(),
      pattern,
      segments: splitPath(pattern),
      handler,
    });
    return this;
  }

  /**
   * @returns {{ handler: Function, params: Record<string,string>, pattern: string } | null}
   */
  match(method, pathname) {
    const actual = splitPath(pathname);
    for (const route of this._routes) {
      if (route.method !== method || route.segments.length !== actual.length) continue;

      const params = {};
      let matched = true;
      for (let i = 0; i < route.segments.length; i++) {
        const expected = route.segments[i];
        if (expected.startsWith(':')) {
          params[expected.slice(1)] = decodeURIComponent(actual[i]);
        } else if (expected !== actual[i]) {
          matched = false;
          break;
        }
      }
      if (matched) {
        return { handler: route.handler, params, pattern: route.pattern };
      }
    }
    return null;
  }

  /** True when the path exists under a different method (for 405 vs 404). */
  hasPath(pathname) {
    const actual = splitPath(pathname);
    return this._routes.some(
      (route) =>
        route.segments.length === actual.length &&
        route.segments.every((s, i) => s.startsWith(':') || s === actual[i])
    );
  }
}

function splitPath(value) {
  return value.split('/').filter(Boolean);
}

module.exports = { Router };
