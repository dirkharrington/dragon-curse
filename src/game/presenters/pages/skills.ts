import { worksIn } from '../../../core/items/use';
import { skillsOf, type Hero } from '../../../core/party/hero';
import { lookup } from '../../../core/state/lookup';
import { partyCards } from '../party';
import type { PageRow, PageSignal } from './page';
import { UsingPage } from './using';

/** What everyone has learned. Skills that heal can be used here. */
export class SkillsPage extends UsingPage {
  protected readonly title = 'Skills';

  protected override tabs(): readonly string[] {
    return partyCards(this.session.content, this.session.state).map(({ name }) => name);
  }

  protected override empty(): string {
    return 'No skills yet. They come with experience.';
  }

  protected rows(): readonly PageRow[] {
    const { content } = this.session;
    return skillsOf(content, this.#hero).map((id) => {
      const skill = lookup(content.skills, id, 'skill');
      const why = this.#reason(id);
      return {
        id,
        label: skill.name,
        value: `${skill.cost} MP`,
        detail: skill.description,
        ...(why === null ? {} : { reason: `${skill.description} ${why}` }),
      };
    });
  }

  protected pick({ id }: PageRow): readonly PageSignal[] {
    const { target } = lookup(this.session.content.skills, id, 'skill');
    return this.use(
      target,
      this.tab,
      (hero) => ({ type: 'useSkill', user: this.tab, skillId: id, target: hero }),
      () => this.#reason(id) === null,
    );
  }

  get #hero(): Hero {
    return this.session.state.party[this.tab] as Hero;
  }

  /** Why a skill cannot be used now. */
  #reason(id: string): string | null {
    const skill = lookup(this.session.content.skills, id, 'skill');
    if (!worksIn(skill, 'field')) {
      return 'It only helps in battle.';
    }
    if (this.#hero.hp === 0) {
      return 'Not while fallen.';
    }
    return skill.cost > this.#hero.mp ? 'Not enough MP.' : null;
  }
}
