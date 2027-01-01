/**
 * Look up an element by id and check its type, so a renamed id fails loudly
 * at start-up instead of silently later.
 * @param id - Element id.
 * @param type - Expected element class.
 * @returns The element.
 */
export function byId<Wanted extends HTMLElement>(
  id: string,
  type: new () => Wanted,
): Wanted {
  const element = document.querySelector(`#${id}`);
  if (!(element instanceof type)) {
    throw new TypeError(`Expected #${id} to be a ${type.name}.`);
  }
  return element;
}

/**
 * Create an element with a class name and, optionally, plain text.
 * @param tag - Tag name.
 * @param className - Space-separated classes.
 * @param text - Text to show, never parsed as HTML.
 * @returns The new element.
 */
export function make<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  className: string,
  text = "",
): HTMLElementTagNameMap[Tag] {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}
