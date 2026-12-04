// lib/navigation.js
// Has the visitor navigated client-side yet? SiteShell marks it on the first
// route change. SplitText reads it: on the first page load, text that is
// already painted on screen must not be hidden and re-animated (it snaps),
// but after a navigation the route wipe covers the page, so it can.
let navigated = false;

export function markNavigated() {
  navigated = true;
}

export function hasNavigated() {
  return navigated;
}
