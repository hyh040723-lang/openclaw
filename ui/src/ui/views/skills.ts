import { html, nothing } from "lit";
import { ref } from "lit/directives/ref.js";
import type {
  ClawHubSearchResult,
  ClawHubSkillDetail,
  SkillMessageMap,
} from "../controllers/skills.ts";
import { clampText } from "../format.ts";
import { resolveSafeExternalUrl } from "../open-external-url.ts";
import type { SkillStatusEntry, SkillStatusReport } from "../types.ts";
import { groupSkills } from "./skills-grouping.ts";
import {
  computeSkillMissing,
  computeSkillReasons,
  renderSkillStatusChips,
} from "./skills-shared.ts";

function safeExternalHref(raw?: string): string | null {
  if (!raw) {
    return null;
  }
  return resolveSafeExternalUrl(raw, window.location.href);
}

export type SkillsStatusFilter = "all" | "ready" | "needs-setup" | "disabled";

export type SkillsProps = {
  connected: boolean;
  loading: boolean;
  report: SkillStatusReport | null;
  error: string | null;
  filter: string;
  statusFilter: SkillsStatusFilter;
  edits: Record<string, string>;
  busyKey: string | null;
  messages: SkillMessageMap;
  detailKey: string | null;
  clawhubQuery: string;
  clawhubResults: ClawHubSearchResult[] | null;
  clawhubSearchLoading: boolean;
  clawhubSearchError: string | null;
  clawhubDetail: ClawHubSkillDetail | null;
  clawhubDetailSlug: string | null;
  clawhubDetailLoading: boolean;
  clawhubDetailError: string | null;
  clawhubInstallSlug: string | null;
  clawhubInstallMessage: { kind: "success" | "error"; text: string } | null;
  onFilterChange: (next: string) => void;
  onStatusFilterChange: (next: SkillsStatusFilter) => void;
  onRefresh: () => void;
  onToggle: (skillKey: string, enabled: boolean) => void;
  onEdit: (skillKey: string, value: string) => void;
  onSaveKey: (skillKey: string) => void;
  onInstall: (skillKey: string, name: string, installId: string) => void;
  onDetailOpen: (skillKey: string) => void;
  onDetailClose: () => void;
  onClawHubQueryChange: (query: string) => void;
  onClawHubDetailOpen: (slug: string) => void;
  onClawHubDetailClose: () => void;
  onClawHubInstall: (slug: string) => void;
};

type StatusTabDef = { id: SkillsStatusFilter; label: string };

type SkillShowcaseCard = {
  title: string;
  description: string;
  hint: string;
};

const STATUS_TABS: StatusTabDef[] = [
  { id: "all", label: "全部" },
  { id: "ready", label: "可用" },
  { id: "needs-setup", label: "待配置" },
  { id: "disabled", label: "已停用" },
];

const SHOWCASE_CARDS: SkillShowcaseCard[] = [
  {
    title: "内容总结",
    description: "把长内容整理成重点摘要，快速抓住结论。",
    hint: "适合会议记录、网页内容和长对话。",
  },
  {
    title: "文案生成",
    description: "帮你起草说明、回复、清单和更自然的表达。",
    hint: "适合日常沟通和快速出稿。",
  },
  {
    title: "任务执行",
    description: "接住你的目标，拆成步骤并持续推进。",
    hint: "适合待办整理、任务分解和跟进提醒。",
  },
  {
    title: "信息整理",
    description: "把零散信息归纳成结构化结果，减少来回翻找。",
    hint: "适合资料汇总、状态梳理和阶段复盘。",
  },
];

function skillMatchesStatus(skill: SkillStatusEntry, status: SkillsStatusFilter): boolean {
  switch (status) {
    case "all":
      return true;
    case "ready":
      return !skill.disabled && skill.eligible;
    case "needs-setup":
      return !skill.disabled && !skill.eligible;
    case "disabled":
      return skill.disabled;
  }
}

function skillStatusClass(skill: SkillStatusEntry): string {
  if (skill.disabled) {
    return "muted";
  }
  return skill.eligible ? "ok" : "warn";
}

export function renderSkills(props: SkillsProps) {
  const skills = props.report?.skills ?? [];

  const statusCounts: Record<SkillsStatusFilter, number> = {
    all: skills.length,
    ready: 0,
    "needs-setup": 0,
    disabled: 0,
  };
  for (const s of skills) {
    if (s.disabled) {
      statusCounts.disabled++;
    } else if (s.eligible) {
      statusCounts.ready++;
    } else {
      statusCounts["needs-setup"]++;
    }
  }

  const afterStatus =
    props.statusFilter === "all"
      ? skills
      : skills.filter((s) => skillMatchesStatus(s, props.statusFilter));

  const filter = props.filter.trim().toLowerCase();
  const filtered = filter
    ? afterStatus.filter((skill) =>
        [skill.name, skill.description, skill.source].join(" ").toLowerCase().includes(filter),
      )
    : afterStatus;
  const groups = groupSkills(filtered);

  const detailSkill = props.detailKey
    ? (skills.find((s) => s.skillKey === props.detailKey) ?? null)
    : null;
  const featuredSkills = skills.filter((skill) => !skill.disabled && skill.eligible).slice(0, 6);

  return html`
    <section class="discover-skills">
      <section class="card discover-skills__hero">
        <div class="discover-skills__hero-copy">
          <div class="discover-skills__eyebrow">Discover 技能</div>
          <div class="discover-skills__title">Discover 可以帮你做什么</div>
          <div class="discover-skills__subtitle">
            这里展示的是你已经接入的能力。先从最常见的事情开始，再在需要时打开更深入的管理。
          </div>
        </div>
        <div class="discover-skills__summary">
          <div class="discover-skills__summary-card">
            <span class="discover-skills__summary-label">可直接使用</span>
            <span class="discover-skills__summary-value">${statusCounts.ready}</span>
          </div>
          <div class="discover-skills__summary-card">
            <span class="discover-skills__summary-label">待配置</span>
            <span class="discover-skills__summary-value">${statusCounts["needs-setup"]}</span>
          </div>
          <div class="discover-skills__summary-card">
            <span class="discover-skills__summary-label">已停用</span>
            <span class="discover-skills__summary-value">${statusCounts.disabled}</span>
          </div>
        </div>
      </section>

      <section class="discover-skills__showcase">
        <div class="discover-skills__section-head">
          <div class="card-title">常见能力</div>
          <div class="card-sub">用更像普通产品的方式看技能，而不是技术能力清单。</div>
        </div>
        <div class="discover-skills__showcase-grid">
          ${SHOWCASE_CARDS.map(
            (card) => html`
              <article class="card discover-skills__showcase-card">
                <div class="discover-skills__showcase-title">${card.title}</div>
                <div class="discover-skills__showcase-description">${card.description}</div>
                <div class="discover-skills__showcase-hint">${card.hint}</div>
                <div class="discover-skills__showcase-meta">可在对话页直接描述这类需求</div>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="discover-skills__installed">
        <div class="discover-skills__section-head">
          <div class="card-title">当前可用能力</div>
          <div class="card-sub">这些是已经准备好的技能，你可以直接开始使用。</div>
        </div>
        ${featuredSkills.length === 0
          ? html`
              <div class="card discover-skills__empty">
                ${!props.connected && !props.report
                  ? "当前还没有连接到 Discover 网关，连接后会在这里看到已接入能力。"
                  : "还没有可直接使用的技能，稍后可以去高级管理里继续配置。"}
              </div>
            `
          : html`
              <div class="discover-skills__feature-grid">
                ${featuredSkills.map(
                  (skill) => html`
                    <button
                      type="button"
                      class="card discover-skills__feature-card"
                      title=${`${skill.name}：查看详情与配置`}
                      aria-label=${`${skill.name}：查看详情与配置`}
                      @click=${() => props.onDetailOpen(skill.skillKey)}
                    >
                      <div class="discover-skills__feature-top">
                        <span class="discover-skills__feature-emoji">${skill.emoji ?? "◌"}</span>
                        <span class="agent-chat__badge" data-status="ready">可用</span>
                      </div>
                      <div class="discover-skills__feature-title">${skill.name}</div>
                      <div class="discover-skills__feature-description">
                        ${clampText(skill.description, 90)}
                      </div>
                      <div class="discover-skills__feature-meta">点开查看详情、开关与配置</div>
                    </button>
                  `,
                )}
              </div>
            `}
      </section>

      <details class="card discover-skills__advanced" ?open=${filtered.length === 0 && props.connected}>
        <summary class="discover-skills__advanced-summary">
          <div>
            <div class="card-title">更多技能与高级管理</div>
            <div class="card-sub">筛选、安装和管理更细的技能状态，都收在这里。</div>
          </div>
          <span class="discover-skills__advanced-hint">展开</span>
        </summary>

        <div class="discover-skills__advanced-body">
          <div class="row" style="justify-content: space-between;">
            <div>
              <div class="card-title">技能库</div>
              <div class="card-sub">查看已安装技能、安装新技能，或继续处理配置。</div>
            </div>
            <button
              class="btn"
              ?disabled=${props.loading || !props.connected}
              @click=${props.onRefresh}
            >
              ${props.loading ? "加载中…" : "刷新"}
            </button>
          </div>

          <div class="agent-tabs" style="margin-top: 14px;">
            ${STATUS_TABS.map(
              (tab) => html`
                <button
                  class="agent-tab ${props.statusFilter === tab.id ? "active" : ""}"
                  @click=${() => props.onStatusFilterChange(tab.id)}
                >
                  ${tab.label}<span class="agent-tab-count">${statusCounts[tab.id]}</span>
                </button>
              `,
            )}
          </div>

          <div
            class="filters"
            style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 12px;"
          >
            <label class="field" style="flex: 1; min-width: 180px;">
              <input
                .value=${props.filter}
                @input=${(e: Event) => props.onFilterChange((e.target as HTMLInputElement).value)}
                placeholder="筛选已安装技能"
                autocomplete="off"
                name="skills-filter"
              />
            </label>
            <div class="muted">已显示 ${filtered.length} 项</div>
          </div>

          <div class="discover-skills__store">
            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
              <div style="font-weight: 600;">ClawHub</div>
              <div class="muted" style="font-size: 13px;">从技能仓库里查找并安装新技能</div>
            </div>
            <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
              <label class="field" style="flex: 1; min-width: 180px;">
                <input
                  .value=${props.clawhubQuery}
                  @input=${(e: Event) =>
                    props.onClawHubQueryChange((e.target as HTMLInputElement).value)}
                  placeholder="搜索 ClawHub 技能…"
                  autocomplete="off"
                  name="clawhub-search"
                />
              </label>
              ${props.clawhubSearchLoading ? html`<span class="muted">搜索中…</span>` : nothing}
            </div>
            ${props.clawhubSearchError
              ? html`<div class="callout danger" style="margin-top: 8px;">
                  ${props.clawhubSearchError}
                </div>`
              : nothing}
            ${props.clawhubInstallMessage
              ? html`<div
                  class="callout ${props.clawhubInstallMessage.kind === "error" ? "danger" : "success"}"
                  style="margin-top: 8px;"
                >
                  ${props.clawhubInstallMessage.text}
                </div>`
              : nothing}
            ${renderClawHubResults(props)}
          </div>

          ${props.error
            ? html`<div class="callout danger" style="margin-top: 12px;">${props.error}</div>`
            : nothing}
          ${filtered.length === 0
            ? html`
                <div class="muted" style="margin-top: 16px">
                  ${!props.connected && !props.report
                    ? "当前尚未连接到网关。"
                    : "没有找到符合条件的技能。"}
                </div>
              `
            : html`
                <div class="agent-skills-groups" style="margin-top: 16px;">
                  ${groups.map((group) => {
                    return html`
                      <details class="agent-skills-group" open>
                        <summary class="agent-skills-header">
                          <span>${group.label}</span>
                          <span class="muted">${group.skills.length}</span>
                        </summary>
                        <div class="list skills-grid">
                          ${group.skills.map((skill) => renderSkill(skill, props))}
                        </div>
                      </details>
                    `;
                  })}
                </div>
              `}
        </div>
      </details>
    </section>

    ${detailSkill ? renderSkillDetail(detailSkill, props) : nothing}
    ${props.clawhubDetailSlug ? renderClawHubDetailDialog(props) : nothing}
  `;
}

function renderClawHubResults(props: SkillsProps) {
  const results = props.clawhubResults;
  if (!results) {
    return nothing;
  }
  if (results.length === 0) {
    return html`<div class="muted" style="margin-top: 8px;">ClawHub 中没有找到相关技能。</div>`;
  }
  return html`
    <div class="list" style="margin-top: 8px;">
      ${results.map(
        (r) => html`
          <div
            class="list-item list-item-clickable"
            @click=${() => props.onClawHubDetailOpen(r.slug)}
          >
            <div class="list-main">
              <div class="list-title">${r.displayName}</div>
              <div class="list-sub">${r.summary ? clampText(r.summary, 120) : r.slug}</div>
            </div>
            <div class="list-meta" style="display: flex; align-items: center; gap: 8px;">
              ${r.version
                ? html`<span class="muted" style="font-size: 12px;">v${r.version}</span>`
                : nothing}
              <button
                class="btn btn--sm"
                ?disabled=${props.clawhubInstallSlug !== null}
                @click=${(e: Event) => {
                  e.stopPropagation();
                  props.onClawHubInstall(r.slug);
                }}
              >
                ${props.clawhubInstallSlug === r.slug ? "安装中…" : "安装"}
              </button>
            </div>
          </div>
        `,
      )}
    </div>
  `;
}

function renderClawHubDetailDialog(props: SkillsProps) {
  const detail = props.clawhubDetail;
  const ensureModalOpen = (el?: Element) => {
    if (!(el instanceof HTMLDialogElement) || el.open) {
      return;
    }
    el.showModal();
  };

  return html`
    <dialog
      class="md-preview-dialog"
      ${ref(ensureModalOpen)}
      @click=${(e: Event) => {
        const dialog = e.currentTarget as HTMLDialogElement;
        if (e.target === dialog) {
          dialog.close();
        }
      }}
      @close=${props.onClawHubDetailClose}
    >
      <div class="md-preview-dialog__panel">
        <div class="md-preview-dialog__header">
          <div class="md-preview-dialog__title">
            ${detail?.skill?.displayName ?? props.clawhubDetailSlug}
          </div>
          <button
            class="btn btn--sm"
            @click=${(e: Event) => {
              (e.currentTarget as HTMLElement).closest("dialog")?.close();
            }}
          >
            关闭
          </button>
        </div>
        <div class="md-preview-dialog__body" style="display: grid; gap: 16px;">
          ${props.clawhubDetailLoading
            ? html`<div class="muted">加载中…</div>`
            : props.clawhubDetailError
              ? html`<div class="callout danger">${props.clawhubDetailError}</div>`
              : detail?.skill
                ? html`
                    <div style="font-size: 14px; line-height: 1.5;">
                      ${detail.skill.summary ?? ""}
                    </div>
                    ${detail.owner?.displayName
                      ? html`<div class="muted" style="font-size: 13px;">
                          作者
                          ${detail.owner.displayName}${detail.owner.handle
                            ? html` (@${detail.owner.handle})`
                            : nothing}
                        </div>`
                      : nothing}
                    ${detail.latestVersion
                      ? html`<div class="muted" style="font-size: 13px;">
                          最新版本：v${detail.latestVersion.version}
                        </div>`
                      : nothing}
                    ${detail.latestVersion?.changelog
                      ? html`<div
                          style="font-size: 13px; border-top: 1px solid var(--border); padding-top: 12px; white-space: pre-wrap;"
                        >
                          ${detail.latestVersion.changelog}
                        </div>`
                      : nothing}
                    ${detail.metadata?.os
                      ? html`<div class="muted" style="font-size: 12px;">
                          支持平台：${detail.metadata.os.join(", ")}
                        </div>`
                      : nothing}
                    <button
                      class="btn primary"
                      ?disabled=${props.clawhubInstallSlug !== null}
                      @click=${() => {
                        if (props.clawhubDetailSlug) {
                          props.onClawHubInstall(props.clawhubDetailSlug);
                        }
                      }}
                    >
                      ${props.clawhubInstallSlug === props.clawhubDetailSlug
                        ? "安装中…"
                        : `安装 ${detail.skill.displayName}`}
                    </button>
                  `
                : html`<div class="muted">没有找到这个技能。</div>`}
        </div>
      </div>
    </dialog>
  `;
}

function renderSkill(skill: SkillStatusEntry, props: SkillsProps) {
  const busy = props.busyKey === skill.skillKey;
  const dotClass = skillStatusClass(skill);

  return html`
    <div class="list-item list-item-clickable" @click=${() => props.onDetailOpen(skill.skillKey)}>
      <div class="list-main">
        <div class="list-title" style="display: flex; align-items: center; gap: 8px;">
          <span class="statusDot ${dotClass}"></span>
          ${skill.emoji ? html`<span>${skill.emoji}</span>` : nothing}
          <span>${skill.name}</span>
        </div>
        <div class="list-sub">${clampText(skill.description, 140)}</div>
      </div>
      <div
        class="list-meta"
        style="display: flex; align-items: center; justify-content: flex-end; gap: 10px;"
      >
        <label class="skill-toggle-wrap" @click=${(e: Event) => e.stopPropagation()}>
          <input
            type="checkbox"
            class="skill-toggle"
            .checked=${!skill.disabled}
            ?disabled=${busy}
            @change=${(e: Event) => {
              e.stopPropagation();
              props.onToggle(skill.skillKey, skill.disabled);
            }}
          />
        </label>
      </div>
    </div>
  `;
}

function renderSkillDetail(skill: SkillStatusEntry, props: SkillsProps) {
  const busy = props.busyKey === skill.skillKey;
  const apiKey = props.edits[skill.skillKey] ?? "";
  const message = props.messages[skill.skillKey] ?? null;
  const canInstall = skill.install.length > 0 && skill.missing.bins.length > 0;
  const showBundledBadge = Boolean(skill.bundled && skill.source !== "openclaw-bundled");
  const missing = computeSkillMissing(skill);
  const reasons = computeSkillReasons(skill);
  const ensureModalOpen = (el?: Element) => {
    if (!(el instanceof HTMLDialogElement) || el.open) {
      return;
    }
    el.showModal();
  };

  return html`
    <dialog
      class="md-preview-dialog"
      ${ref(ensureModalOpen)}
      @click=${(e: Event) => {
        const dialog = e.currentTarget as HTMLDialogElement;
        if (e.target === dialog) {
          dialog.close();
        }
      }}
      @close=${props.onDetailClose}
    >
      <div class="md-preview-dialog__panel">
        <div class="md-preview-dialog__header">
          <div
            class="md-preview-dialog__title"
            style="display: flex; align-items: center; gap: 8px;"
          >
            <span class="statusDot ${skillStatusClass(skill)}"></span>
            ${skill.emoji ? html`<span style="font-size: 18px;">${skill.emoji}</span>` : nothing}
            <span>${skill.name}</span>
          </div>
          <button
            class="btn btn--sm"
            @click=${(e: Event) => {
              (e.currentTarget as HTMLElement).closest("dialog")?.close();
            }}
          >
            关闭
          </button>
        </div>
        <div class="md-preview-dialog__body" style="display: grid; gap: 16px;">
          <div>
            <div style="font-size: 14px; line-height: 1.5; color: var(--text);">
              ${skill.description}
            </div>
            ${renderSkillStatusChips({ skill, showBundledBadge })}
          </div>

          ${missing.length > 0
            ? html`
                <div
                  class="callout"
                  style="border-color: var(--warn-subtle); background: var(--warn-subtle); color: var(--warn);"
                >
                  <div style="font-weight: 600; margin-bottom: 4px;">缺少依赖</div>
                  <div>${missing.join(", ")}</div>
                </div>
              `
            : nothing}
          ${reasons.length > 0
            ? html`
                <div class="muted" style="font-size: 13px;">原因：${reasons.join(", ")}</div>
              `
            : nothing}

          <div style="display: flex; align-items: center; gap: 12px;">
            <label class="skill-toggle-wrap">
              <input
                type="checkbox"
                class="skill-toggle"
                .checked=${!skill.disabled}
                ?disabled=${busy}
                @change=${() => props.onToggle(skill.skillKey, skill.disabled)}
              />
            </label>
            <span style="font-size: 13px; font-weight: 500;">
              ${skill.disabled ? "已停用" : "已启用"}
            </span>
            ${canInstall
              ? html`<button
                  class="btn"
                  ?disabled=${busy}
                  @click=${() => props.onInstall(skill.skillKey, skill.name, skill.install[0].id)}
                >
                  ${busy ? "安装中…" : skill.install[0].label}
                </button>`
              : nothing}
          </div>

          ${message
            ? html`<div class="callout ${message.kind === "error" ? "danger" : "success"}">
                ${message.message}
              </div>`
            : nothing}
          ${skill.primaryEnv
            ? html`
                <div style="display: grid; gap: 8px;">
                  <div class="field">
                    <span
                      >API 密钥
                      <span class="muted" style="font-weight: normal; font-size: 0.88em;"
                        >(${skill.primaryEnv})</span
                      ></span
                    >
                    <input
                      type="password"
                      .value=${apiKey}
                      @input=${(e: Event) =>
                        props.onEdit(skill.skillKey, (e.target as HTMLInputElement).value)}
                    />
                  </div>
                  ${(() => {
                    const href = safeExternalHref(skill.homepage);
                    return href
                      ? html`<div class="muted" style="font-size: 13px;">
                          获取密钥：
                          <a href="${href}" target="_blank" rel="noopener noreferrer"
                            >${skill.homepage}</a
                          >
                        </div>`
                      : nothing;
                  })()}
                  <button
                    class="btn primary"
                    ?disabled=${busy}
                    @click=${() => props.onSaveKey(skill.skillKey)}
                  >
                    保存密钥
                  </button>
                </div>
              `
            : nothing}

          <div
            style="border-top: 1px solid var(--border); padding-top: 12px; display: grid; gap: 6px; font-size: 12px; color: var(--muted);"
          >
            <div><span style="font-weight: 600;">来源：</span> ${skill.source}</div>
            <div style="font-family: var(--mono); word-break: break-all;">${skill.filePath}</div>
            ${(() => {
              const safeHref = safeExternalHref(skill.homepage);
              return safeHref
                ? html`<div>
                    <a href="${safeHref}" target="_blank" rel="noopener noreferrer"
                      >${skill.homepage}</a
                    >
                  </div>`
                : nothing;
            })()}
          </div>
        </div>
      </div>
    </dialog>
  `;
}
