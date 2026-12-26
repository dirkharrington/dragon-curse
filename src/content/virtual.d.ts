/** The content files, read and checked when the game is built. */
declare module 'virtual:content' {
  // An import statement here would silently turn the type into `any`.
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports
  const content: import('./types').GameContent;
  export default content;
}
