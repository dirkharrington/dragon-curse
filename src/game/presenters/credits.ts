import type { CreditsCard } from '../../content/types';
import { SECRETS_PLANNED } from '../../content/secrets';
import { countFound, knownQuests } from '../../core/journal/journal';
import { levelAt } from '../../core/party/hero';
import { leaderOf } from '../../core/state/state';
import { clockTime } from './pages/slots';
import type { Session } from './session';

/** The screens of the credits: how it ended, what the player did, and who made the game. */
export function creditsOf({ content, state, seconds }: Session): readonly CreditsCard[] {
  const { flags, beaten } = state;
  const quests = knownQuests(flags, content.quests).filter(({ isDone }) => isDone).length;
  const creatures = Object.values(beaten).reduce((sum, count) => sum + count, 0);
  return [
    ...content.endings
      .filter(({ now }) => flags[now] === true)
      .map(({ name, about }): CreditsCard => ({ title: name, lines: [{ label: about }] })),
    {
      title: 'Your journey',
      lines: [
        { label: 'Time played', value: clockTime(seconds) },
        { label: 'Level', value: String(levelAt(leaderOf(state).xp)) },
        { label: 'Secrets', value: `${countFound(flags, content.secrets)} of ${SECRETS_PLANNED}` },
        { label: 'Quests', value: `${quests} of ${content.quests.length}` },
        { label: 'Creatures beaten', value: String(creatures) },
      ],
    },
    ...content.credits,
  ];
}

/** A screen of the credits in words. */
export const creditsWords = ({ title, lines }: CreditsCard): string =>
  [title, ...lines.map(({ label, value }) => (value === undefined ? label : `${label}: ${value}`))]
    .map((part) => (/[.!?]$/.test(part) ? part : `${part}.`))
    .join(' ');
