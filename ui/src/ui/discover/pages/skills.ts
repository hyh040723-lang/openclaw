import { html, nothing, type TemplateResult } from "lit";
import type { SkillsProps } from "../../views/skills.ts";

type DiscoverSkillsPageProps = {
  skillsView: SkillsProps;
  advancedContent?: TemplateResult;
};

const RECOMMENDED_SKILLS = [
  {
    title: "内容总结",
    description: "把长内容整理成重点摘要，快速抓住结论。",
  },
  {
    title: "文案生成",
    description: "帮你起草说明、回复、清单和自然表达。",
  },
  {
    title: "任务执行",
    description: "接住你的目标，拆成步骤并持续推进。",
  },
  {
    title: "信息整理",
    description: "把零散信息归纳成清楚结构，减少来回翻找。",
  },
];

export function renderDiscoverSkillsPage(props: DiscoverSkillsPageProps) {
  const { skillsView, advancedContent = nothing } = props;
  const featured = (skillsView.report?.skills ?? [])
    .filter((skill) => !skill.disabled)
    .slice(0, 6);

  return html`
    <section class="discover-skills-page">
      <section class="discover-section">
        <div class="discover-section__title">推荐技能</div>
        <div class="discover-card-grid">
          ${RECOMMENDED_SKILLS.map(
            (skill) => html`
              <article class="discover-card discover-card--soft">
                <div class="discover-card__title">${skill.title}</div>
                <div class="discover-card__body">${skill.description}</div>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="discover-section">
        <div class="discover-section__title">全部技能</div>
        <div class="discover-card-grid">
          ${featured.length === 0
            ? html`<div class="discover-empty">连接后会在这里看到可用技能。</div>`
            : featured.map(
                (skill) => html`
                  <button
                    type="button"
                    class="discover-card discover-card--action"
                    @click=${() => skillsView.onDetailOpen(skill.skillKey)}
                  >
                    <div class="discover-card__title">${skill.name}</div>
                    <div class="discover-card__body">${skill.description}</div>
                    <div class="discover-card__meta">点开查看详情或继续配置</div>
                  </button>
                `,
              )}
        </div>
      </section>

      <details class="discover-advanced">
        <summary>高级技能管理</summary>
        <div class="discover-advanced__body">${advancedContent}</div>
      </details>
    </section>
  `;
}
