SwaggerUIBundle({
  url: '/api-docs/openapi.yaml',
  dom_id: '#swagger-ui',
  validatorUrl: null,
  showMutatedRequest: false,
  requestInterceptor(request) {
    const url = new URL(request.url, window.location.origin);
    const method = request.method?.toUpperCase();

    if (
      url.origin === window.location.origin &&
      url.pathname.startsWith('/api/v1/') &&
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)
    ) {
      const csrfCookie = document.cookie.split('; ').find((cookie) => cookie.startsWith('XSRF-TOKEN='));
      if (csrfCookie) {
        request.headers['X-XSRF-TOKEN'] = decodeURIComponent(csrfCookie.slice('XSRF-TOKEN='.length));
      }
    }

    return request;
  },
});
