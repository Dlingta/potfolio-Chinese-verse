/**
 * 将静态资源路径规范化为兼容根路径与 GitHub Pages 子路径（如 /repo-name/）的地址
 */
export function assetUrl(path: string): string;
export function assetUrl(path?: string): string | undefined;
export function assetUrl(path?: string): string | undefined {
  if (!path) return path;
  if (/^(https?:|data:|blob:|\/\/)/.test(path)) return path;
  const clean = path.replace(/^\.?\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}
