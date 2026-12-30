/** The content files, read and checked when the game is built. */
declare module 'virtual:content' {
  /** Loads them. In the finished game they are files of their own. */
  // An import statement here would silently turn the type into `any`.
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports
  const loadContent: () => Promise<import('./types').GameContent>;
  export default loadContent;
}
