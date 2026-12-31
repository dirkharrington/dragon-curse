import type { DialogueModel } from './dialogue';

/** Puts what happens on the screen into words, for people who cannot see it. */
export class Narrator {
  #page = '';
  #answer: string | null = null;
  #about = '';

  /** The question that the last words belong to, or an empty text when they already held it. */
  get about(): string {
    return this.#about;
  }

  /**
   * What to say now, or null when nothing is new.
   *
   * @param news What has just slid in at the top: the name of a place, or an award.
   */
  tell(news: string | null, { speaker, pageText, menu }: DialogueModel): string | null {
    const page = speaker === null || pageText === '' ? pageText : `${speaker}: ${pageText}`;
    const answer = menu?.selected.label ?? null;
    const isNewPage = page !== this.#page;
    const isNewAnswer = answer !== this.#answer;
    const isFirstAnswer = isNewAnswer && this.#answer === null;
    this.#page = page;
    this.#answer = answer;

    if (news === null && !isNewPage && !isNewAnswer) {
      return null;
    }
    // Listeners may not have heard the end of the question when the answers appear.
    const isWhole = isNewPage || isFirstAnswer;
    const words = isWhole ? [page, answer].filter(Boolean).join(': ') : answer;
    this.#about = isWhole || answer === null ? '' : page;
    return [news, words].filter(Boolean).join('. ');
  }
}
