import type { AppViewState } from "../app-view-state.ts";
import { resolveAgentAvatarUrl } from "../views/agents-utils.ts";

const DEFAULT_DISCOVER_STATUS = "随时准备帮你整理想法、拆解任务并推进执行。";
const NEUTRAL_ASSISTANT_NAME = "我的助手";

type DiscoverProfileState = Pick<
  AppViewState,
  "assistantName" | "assistantAvatar" | "chatAvatarUrl" | "settings"
>;

export function resolveDiscoverAssistantName(state: DiscoverProfileState): string {
  const customName = state.settings.discoverAssistantName?.trim();
  if (customName) {
    return customName;
  }
  const runtimeName = state.assistantName?.trim();
  if (runtimeName && runtimeName !== "Discover") {
    return runtimeName;
  }
  return NEUTRAL_ASSISTANT_NAME;
}

export function resolveDiscoverAssistantStatus(state: DiscoverProfileState): string {
  return state.settings.discoverAssistantStatus?.trim() || DEFAULT_DISCOVER_STATUS;
}

export function resolveDiscoverAssistantAvatar(
  state: DiscoverProfileState,
  _basePath: string,
): string {
  const name = resolveDiscoverAssistantName(state);
  return (
    state.settings.discoverAssistantAvatar?.trim() ||
    resolveAgentAvatarUrl({
      identity: {
        avatar: state.assistantAvatar ?? undefined,
        avatarUrl: state.chatAvatarUrl ?? undefined,
      },
    }) ||
    buildNeutralAssistantAvatar(name)
  );
}

function buildNeutralAssistantAvatar(name: string): string {
  const initial = Array.from(name.trim())[0] ?? "A";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none"><rect width="96" height="96" rx="28" fill="#15171b"/><circle cx="48" cy="36" r="16" fill="#f5f6f8"/><path d="M24 76c3-13 12-20 24-20s21 7 24 20" fill="#f5f6f8"/><text x="48" y="88" text-anchor="middle" font-size="0">${initial}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
