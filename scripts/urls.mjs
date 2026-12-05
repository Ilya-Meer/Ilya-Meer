/** Path of the file in dist/ that serves a site URL. */
export function distPathFor(url) {
  const path = url.replace(/^\//, '');
  return path === '' || path.endsWith('/') ? `${path}index.html` : path;
}

/** URLs from `urls` whose output file does not exist, in their original order. */
export function missingUrls(urls, exists) {
  return urls.filter((url) => !exists(distPathFor(url)));
}
