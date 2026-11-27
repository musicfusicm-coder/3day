// The server advances a bounded migration batch per request on older sites.
export async function readAPI(url, options) {
  for (;;) {
    const response = await fetch(url, options);
    if (
      response.status !== 503 ||
      (
        await response
          .clone()
          .json()
          .catch(() => ({}))
      ).error !== "indexing"
    )
      return response;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}
