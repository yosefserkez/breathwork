/** Opens a view. `search` is a query string such as "?p=box", or "" for the first view. */
export function navigate(search: string) {
  history.pushState(null, "", search || location.pathname)
  dispatchEvent(new PopStateEvent("popstate"))
  scrollTo(0, 0)
}
