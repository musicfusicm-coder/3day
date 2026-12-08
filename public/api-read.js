// The server advances a bounded migration batch per request on older sites.
export async function readAPI(url, options) {
  const maxAttempts = 5;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const response = await fetch(url, options);
    if (
      attempt === maxAttempts ||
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
