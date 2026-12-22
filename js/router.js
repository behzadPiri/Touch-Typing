/** Hash-based SPA router with not-found & error hooks */

const routes = new Map();
let current = null;
let onChange = null;
let onNotFound = null;
let onError = null;

export function registerRoute(name, handler) {
  routes.set(name, handler);
}

export function setRouteChangeHandler(fn) {
  onChange = fn;
}

export function setNotFoundHandler(fn) {
  onNotFound = fn;
}

export function setErrorHandler(fn) {
  onError = fn;
}

export function parseHash() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [name, ...rest] = raw.split("/");
  return { name: name || "home", params: rest.filter(Boolean) };
}

export function navigate(name, params = []) {
  const path = params.length ? `#/${name}/${params.join("/")}` : `#/${name}`;
  if (location.hash === path) {
    runRoute();
  } else {
    location.hash = path;
  }
}

export function runRoute() {
  const parsed = parseHash();
  const { name, params } = parsed;
  current = parsed;
  try {
    if (onChange) onChange(name, params);
    const handler = routes.get(name);
    if (handler) handler(params);
    else if (onNotFound) onNotFound(parsed);
    else if (routes.has("home")) routes.get("home")(params);
  } catch (error) {
    if (onError) onError(error, parsed);
    else throw error;
  }
}

export function startRouter() {
  window.addEventListener("hashchange", runRoute);
  if (!location.hash) location.hash = "#/home";
  else runRoute();
}

export function getCurrentRoute() {
  return current || parseHash();
}
