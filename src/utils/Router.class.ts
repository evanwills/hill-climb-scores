import type { IRouter } from '../../types/router';

let router : HCrouter|null = null;

class HCrouter implements IRouter {
  _fullPath : string[] = [];
  _currentPath : string[] = [];

  constructor() {
    this._fullPath = window.location.pathname.replace(/^\//, '').split('/');
    this._currentPath = [...this._fullPath];
  }

  get fullPath() : string[] {
    return this._fullPath;
  }

  get currentPath() : string[] {
    return this._currentPath;
  }

  get path() : string {
    return this._fullPath.join('/');
  }

  get level() : number {
    return (this._fullPath.length - this._currentPath.length);
  }

  /**
   *
   * @returns
   */
  getNextPath() : string|null {
    if (this._currentPath.length === 0) {
      return null;
    }

    const next = this._currentPath.shift();

    if (next === undefined) {
      return null;
    }

    return next;
  }

  resetNextPath() : void {
    this._currentPath = [...this._fullPath];
  }
}

/**
 * Singleton class to manage the router.
 */
export default () : IRouter => {
  if (router === null) {
    router = new HCrouter();
  }

  return router;
};
