import { currentMap } from '../../../core/world/explore';
import { partyCards } from '../party';
import type { Session } from '../session';
import { Page, sound, type PageId, type PageRow, type PageSignal, type SideView } from './page';

/** The gold of the party, as it stands in the bar of a page. */
export function goldWords({ state }: Session): string {
  return `${state.gold} gold`;
}

const ROWS: readonly PageRow[] = [
  { id: 'items', label: 'Items', detail: 'Use potions, and look at what is in the bag.' },
  { id: 'equipment', label: 'Equipment', detail: 'Change weapons, armour, shields and charms.' },
  { id: 'skills', label: 'Skills', detail: 'Look at what everyone has learned, and use it.' },
  { id: 'journal', label: 'Journal', detail: 'What you were asked to do, have beaten and have found.' },
  { id: 'map', label: 'Map', detail: 'Where you are, and where you have been.' },
  { id: 'save', label: 'Save', detail: 'Write down how far you have come.' },
  { id: 'settings', label: 'Settings', detail: 'Speeds, large text, battles, difficulty, effects, volumes, keys, and a way to report a problem.' },
  { id: 'title', label: 'Back to title', detail: 'Stop playing for now.' },
];

/** The menu that stops the walk around the world. */
export class MainMenuPage extends Page {
  protected readonly title = 'Menu';

  constructor(private readonly session: Session) {
    super();
  }

  protected override corner(): string {
    const { content, state } = this.session;
    return `${currentMap(content, state).name}   ${goldWords(this.session)}`;
  }

  protected rows(): readonly PageRow[] {
    return ROWS;
  }

  protected side(): SideView {
    const { content, state } = this.session;
    return { kind: 'party', heroes: partyCards(content, state), cursor: null };
  }

  protected pick({ id }: PageRow): readonly PageSignal[] {
    if (id !== 'title') {
      return [sound('confirm'), { type: 'opened', page: id as PageId }];
    }
    this.ask('Anything since your last save will be lost. Stop playing?', 'Stop', 'Play on', () => [
      { type: 'quit' },
    ]);
    return [sound('confirm')];
  }
}
