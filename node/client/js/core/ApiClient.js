/**
 * Error carrying the server's machine-readable error code.
 */
export class ApiError extends Error {
  constructor(message, { code = 'UNKNOWN', status = 0, details } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/**
 * Thin wrapper around fetch for the versioned JSON API. Unwraps the response
 * envelope and converts failures into ApiError.
 */
export class ApiClient {
  constructor({ baseUrl = '/api/v1' } = {}) {
    this.baseUrl = baseUrl;
  }

  fetchClientConfig() {
    return this._request('GET', '/config');
  }

  createSession() {
    return this._request('POST', '/sessions', {});
  }

  dispatchEvent(sessionId, type) {
    return this._request('POST', `/sessions/${encodeURIComponent(sessionId)}/events`, { type });
  }

  /**
   * Holds a connection open for as long as this window exists. The server
   * uses it to notice when the window is closed and ends itself.
   */
  holdLifecycleConnection() {
    return new EventSource(`${this.baseUrl}/lifecycle`);
  }

  async _request(method, path, body) {
    let response;
    try {
      response = await fetch(this.baseUrl + path, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (err) {
      throw new ApiError('The application server is not reachable', { code: 'NETWORK_ERROR' });
    }

    let envelope = null;
    try {
      envelope = await response.json();
    } catch (err) {
      throw new ApiError('The server returned an unreadable response', {
        code: 'BAD_RESPONSE',
        status: response.status,
      });
    }

    if (!response.ok || !envelope.ok) {
      const error = envelope.error || {};
      throw new ApiError(error.message || 'Request failed', {
        code: error.code,
        status: response.status,
        details: error.details,
      });
    }

    return envelope.data;
  }
}
