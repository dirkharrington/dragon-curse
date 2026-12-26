import type { DialogueModel } from './dialogue';

/** Puts what happens on the screen into words, for people who cannot see it. */
export class Narrator {
  #page = '';
  #answer: string | null = null;

  /**
   * What to say now, or null when nothing is new.
   *
   * @param place The name of a place that has just come into view.
   */
  tell(place: string | null, { speaker, pageText, menu }: DialogueModel): string | null {
    const page = speaker === null || pageText === '' ? pageText : `${speaker}: ${pageText}`;
    const answer = menu?.selected.label ?? null;
    const isNewPage = page !== this.#page;
    const isNewAnswer = answer !== this.#answer;
    const isFirstAnswer = isNewAnswer && this.#answer === null;
    this.#page = page;
    this.#answer = answer;

    if (place === null && !isNewPage && !isNewAnswer) {
      return null;
    }
    // Listeners may not have heard the end of the question when the answers appear.
    const words = isNewPage || isFirstAnswer ? [page, answer].filter(Boolean).join(': ') : answer;
    return [place, words].filter(Boolean).join('. ');
  }
}
