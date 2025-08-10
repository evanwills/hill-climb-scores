export interface IRouter {
  fullPath: string[],
  currentPath: string[],
  path: string,
  level: number,
  getNextPath: () => string|null,
  resetNextPath: () => void,
}
