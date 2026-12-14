/**
 * Resolve a public-directory path (e.g. "/images/foo.jpg") against Vite's BASE_URL
 * so assets load reliably on both root domains and GitHub Pages project subpaths.
 */
export function resolveAssetUrl(assetPath: string): string {
  const cleanPath = assetPath.replace(/^\/+/, "");
  return `${import.meta.env.BASE_URL}${cleanPath}`;
}
