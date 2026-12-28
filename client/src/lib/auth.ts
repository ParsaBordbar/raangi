export function currentUrl(location: { pathname: string; search: string }) {
  return `${location.pathname}${location.search}`;
}

export function signInPath(returnTo: string, mode: 'signin' | 'signup' = 'signin') {
  return `/auth?mode=${mode}&next=${encodeURIComponent(returnTo)}`;
}
