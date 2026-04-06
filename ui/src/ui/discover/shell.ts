import { html, type TemplateResult } from "lit";
import type { AppViewState } from "../app-view-state.ts";
import {
  activateTab,
  renderSidebarConnectionStatus,
  renderTopbarModelSwitch,
  renderTopbarThemeModeToggle,
} from "../app-render.helpers.ts";
import { icons } from "../icons.ts";
import { iconForTab, pathForTab, titleForTab, type Tab } from "../navigation.ts";
import { agentLogoUrl } from "../views/agents-utils.ts";
import { DISCOVER_PRIMARY_TABS } from "./navigation.ts";

type DiscoverShellProps = {
  state: AppViewState;
  basePath: string;
  title: string;
  subtitle: string;
  content: TemplateResult;
};

export function renderDiscoverShell(props: DiscoverShellProps) {
  const { state, basePath, title, subtitle, content } = props;
  const isChat = state.tab === "chat";

  return html`
    <div class="discover-app ${isChat ? "discover-app--chat" : ""}">
      <aside class="discover-shell__sidebar" aria-label="主导航">
        <div class="discover-shell__brand">
          <img class="discover-shell__brand-logo" src=${agentLogoUrl(basePath)} alt="Discover" />
          <div class="discover-shell__brand-copy">
            <div class="discover-shell__brand-title">Discover</div>
            <div class="discover-shell__brand-sub">你的桌面智能助手</div>
          </div>
        </div>

        <nav class="discover-shell__nav">
          ${DISCOVER_PRIMARY_TABS.map((tab) => renderDiscoverNavItem(state, tab))}
        </nav>

        <div class="discover-shell__sidebar-foot">
          ${renderSidebarConnectionStatus(state)}
        </div>
      </aside>

      <section class="discover-shell__main">
        <header class="discover-shell__topbar">
          <div class="discover-shell__page-copy">
            <div class="discover-shell__page-title">${title}</div>
            <div class="discover-shell__page-subtitle">${subtitle}</div>
          </div>
          <div class="discover-shell__actions">
            ${renderTopbarModelSwitch(state)}
            ${renderTopbarThemeModeToggle(state)}
          </div>
        </header>

        <main class="discover-shell__content ${isChat ? "discover-shell__content--chat" : ""}">
          ${content}
        </main>
      </section>
    </div>
  `;
}

function renderDiscoverNavItem(state: AppViewState, tab: Tab) {
  const href = pathForTab(tab, state.basePath);
  const active = state.tab === tab;

  return html`
    <a
      href=${href}
      class="discover-shell__nav-item ${active ? "discover-shell__nav-item--active" : ""}"
      aria-current=${active ? "page" : "false"}
      @click=${(event: MouseEvent) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }
        event.preventDefault();
        activateTab(state, tab);
      }}
    >
      <span class="discover-shell__nav-icon" aria-hidden="true">${icons[iconForTab(tab)]}</span>
      <span class="discover-shell__nav-label">${titleForTab(tab)}</span>
    </a>
  `;
}
