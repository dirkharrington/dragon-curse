/**
 * Loads something that lies in several files, all at the same time, and puts it together. Fails
 * if one of them does not arrive.
 *
 * @param ask Asks for a file, as `fetch` does.
 */
export async function loadParts(files: readonly string[], ask: (file: string) => Promise<Response>): Promise<unknown> {
  const parts = await Promise.all(
    files.map(async (file) => {
      const answer = await ask(file);
      if (!answer.ok) {
        throw new Error(`"${file}" did not arrive: ${answer.status}`);
      }
      return (await answer.json()) as object;
    }),
  );
  return Object.assign({}, ...parts) as unknown;
}
