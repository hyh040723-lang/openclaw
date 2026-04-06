import { html, nothing } from "lit";
import type { AppViewState } from "../../app-view-state.ts";
import { resolveChatModelSelectState } from "../../chat-model-select-state.ts";
import { formatChatModelDisplay } from "../../chat-model-ref.ts";
import type { ExecApprovalRequest } from "../../controllers/exec-approval.ts";
import { formatRelativeTimestamp } from "../../format.ts";
import type { ChatProps } from "../../views/chat.ts";
import { renderChat } from "../../views/chat.ts";
import {
  resolveDiscoverAssistantAvatar,
  resolveDiscoverAssistantName,
  resolveDiscoverAssistantStatus,
} from "../profile.ts";

type DiscoverChatPageProps = {
  state: AppViewState;
  basePath: string;
  chatView: ChatProps;
};

type DiscoverAssistantState = "idle" | "working" | "waiting" | "sleeping" | "done";

export function renderDiscoverChatPage(props: DiscoverChatPageProps) {
  const { state, chatView, basePath } = props;
  const assistantName = resolveDiscoverAssistantName(state);
  const assistantStatus = resolveDiscoverAssistantStatus(state);
  const assistantAvatar = resolveDiscoverAssistantAvatar(state, basePath);
  const activeApproval = state.execApprovalQueue[0] ?? null;
  const hasConversation =
    state.chatMessages.length > 0 || state.chatLoading || state.chatStream !== null;
  const assistantState = resolveAssistantState(state, hasConversation, Boolean(activeApproval));
  const stateLabel = resolveAssistantStateLabel(assistantState);
  const modelState = resolveChatModelSelectState(state);
  const modelLabel = modelState.currentOverride
    ? formatChatModelDisplay(modelState.currentOverride)
    : modelState.defaultLabel;
  const activeWorkLabel = resolveAssistantWorkLabel(
    state,
    assistantName,
    assistantState,
    activeApproval,
  );
  const [modelName, modelSource] = splitModelLabel(modelLabel);
  const currentSession = (state.sessionsResult?.sessions ?? []).find((row) => row.key === state.sessionKey);
  const recentSessions = (state.sessionsResult?.sessions ?? [])
    .filter((row) => row.key !== state.sessionKey)
    .slice(0, 3);
  const latestHandledLabel = resolveLatestHandledLabel(
    currentSession?.displayName || currentSession?.label || currentSession?.key || null,
    activeWorkLabel,
    assistantState,
  );
  const latestCompletedLabel = resolveLatestCompletedLabel(recentSessions);
  const connectionLabel = state.connected ? "在线" : "离线";
  const connectionDetail = state.connected ? "连接正常" : "等待连接恢复";

  if (hasConversation) {
    return html`
      <section class="discover-chat discover-chat--workspace">
        <div class="discover-chat__workspace-head">
          ${renderAssistantIdentity({
            assistantAvatar,
            assistantName,
            statusText: state.chatSending ? "正在帮你处理当前任务。" : assistantStatus,
          })}
          <button
            type="button"
            class="btn btn--ghost"
            @click=${() => state.handleSendChat("/new", { restoreDraft: true })}
          >
            新对话
          </button>
        </div>

        <div class="discover-chat__workspace-layout">
          <section class="discover-chat__workspace-main">
            ${renderAssistantStatus({
              assistantName,
              assistantState,
            })}

            <article class="discover-chat__conversation-card">
              <div class="discover-chat__conversation-head">
                <div>
                  <div class="discover-chat__conversation-title">${assistantName} 的工作区</div>
                  <div class="discover-chat__conversation-subtitle">
                    你和 ${assistantName} 的当前对话会留在这里，方便继续推进同一个话题。
                  </div>
                </div>
                <div class="discover-chat__conversation-badge">${stateLabel}</div>
              </div>
              ${renderChat(chatView)}
            </article>
          </section>
          ${renderAssistantSidebar({
            assistantAvatar,
            assistantName,
            assistantStatus,
            stateLabel,
            modelName,
            modelSource,
            activeWorkLabel,
            latestHandledLabel,
            latestCompletedLabel,
            connectionLabel,
            connectionDetail,
          })}
        </div>
      </section>
    `;
  }

  return html`
    <section class="discover-chat discover-chat--home">
      <div class="discover-chat__home-layout">
        <div class="discover-chat__hero">
          ${renderAssistantIdentity({
            assistantAvatar,
            assistantName,
            statusText: assistantStatus,
            hero: true,
          })}

          <div class="discover-chat__composer">
            <div class="discover-chat__composer-head">
              <div>
                <div class="discover-chat__composer-title">告诉 ${assistantName} 你想做什么</div>
                <div class="discover-chat__composer-subtitle">
                  直接说出你的问题、目标，或者想让 ${assistantName} 帮你处理的一件事。
                </div>
              </div>
              <button
                type="button"
                class="btn btn--ghost"
                @click=${() => state.handleSendChat("/new", { restoreDraft: true })}
              >
                新对话
              </button>
            </div>

            <textarea
              class="discover-chat__composer-input"
              .value=${state.chatMessage}
              ?disabled=${!state.connected || state.chatSending}
              placeholder=${state.connected
                ? `和 ${assistantName} 说点什么，比如：帮我整理今天要推进的 3 件事`
                : "等待连接后开始"}
              @input=${(event: Event) =>
                state.setChatMessage((event.target as HTMLTextAreaElement).value)}
              @keydown=${async (event: KeyboardEvent) => {
                if (event.key === "Enter" && !event.shiftKey && state.connected) {
                  event.preventDefault();
                  await state.handleSendChat();
                }
              }}
            ></textarea>

            <div class="discover-chat__composer-actions">
              <div class="discover-chat__quick-actions">
                ${["整理今天的任务", "总结刚刚的内容", "帮我规划下一步"].map(
                  (prompt) => html`
                    <button
                      type="button"
                      class="discover-chat__quick-chip"
                      @click=${async () => {
                        state.setChatMessage(prompt);
                        await state.handleSendChat();
                      }}
                    >
                      ${prompt}
                    </button>
                  `,
                )}
              </div>
              <button
                type="button"
                class="btn primary"
                ?disabled=${!state.connected || state.chatSending}
                @click=${() => state.handleSendChat()}
              >
                ${state.chatSending ? "发送中…" : "发送"}
              </button>
            </div>
          </div>

          ${renderAssistantStatus({
            assistantName,
            assistantState,
          })}

          <section class="discover-chat__recent">
            <div class="discover-chat__recent-head">
              <div>
                <div class="discover-chat__recent-heading">最近话题</div>
                <div class="discover-chat__recent-note">
                  如果你最近和 ${assistantName} 聊过内容，可以从这里继续上一次的话题。
                </div>
              </div>
            </div>
            <div class="discover-chat__recent-grid">
              ${recentSessions.length === 0
                ? html`
                    <div class="discover-chat__empty-card">
                      开始第一段对话后，这里会显示 ${assistantName} 最近帮你处理过的话题。
                    </div>
                  `
                : recentSessions.map(
                    (session) => html`
                      <button
                        type="button"
                        class="discover-chat__recent-card"
                        @click=${() => chatView.onSessionSelect?.(session.key)}
                      >
                        <span class="discover-chat__recent-title">
                          ${session.displayName || session.label || session.key}
                        </span>
                        <span class="discover-chat__recent-meta">
                          ${session.updatedAt
                            ? formatRelativeTimestamp(session.updatedAt)
                            : "刚刚更新"}
                        </span>
                      </button>
                    `,
                  )}
            </div>
          </section>
        </div>
        ${renderAssistantSidebar({
          assistantAvatar,
          assistantName,
          assistantStatus,
          stateLabel,
          modelName,
          modelSource,
          activeWorkLabel,
          latestHandledLabel,
          latestCompletedLabel,
          connectionLabel,
          connectionDetail,
        })}
      </div>
    </section>
  `;
}

function resolveAssistantState(
  state: AppViewState,
  hasConversation: boolean,
  hasPendingApproval: boolean,
): DiscoverAssistantState {
  if (!state.connected) {
    return "sleeping";
  }
  if (state.chatSending || state.chatLoading || state.chatStream !== null) {
    return "working";
  }
  if (hasPendingApproval) {
    return "waiting";
  }
  if (state.chatMessage.trim()) {
    return "waiting";
  }
  if (hasConversation) {
    return "done";
  }
  return "idle";
}

function resolveAssistantStateLabel(assistantState: DiscoverAssistantState) {
  switch (assistantState) {
    case "working":
      return "正在处理";
    case "waiting":
      return "等待你的下一步";
    case "sleeping":
      return "未连接";
    case "done":
      return "已完成";
    default:
      return "空闲中";
  }
}

function renderAssistantIdentity(props: {
  assistantAvatar: string;
  assistantName: string;
  statusText: string;
  hero?: boolean;
}) {
  const { assistantAvatar, assistantName, statusText, hero = false } = props;
  return html`
    <div class="discover-chat__assistant ${hero ? "discover-chat__assistant--hero" : ""}">
      <img class="discover-chat__assistant-avatar" src=${assistantAvatar} alt=${assistantName} />
      <div class="discover-chat__assistant-copy">
        <div class="discover-chat__assistant-name">${assistantName}</div>
        <div class="discover-chat__assistant-status">${statusText}</div>
      </div>
    </div>
  `;
}

function renderAssistantStatus(props: {
  assistantName: string;
  assistantState: DiscoverAssistantState;
}) {
  const { assistantName, assistantState } = props;
  const badgeCopy = resolveAssistantStateLabel(assistantState);
  const bodyCopy =
    assistantState === "working"
      ? `${assistantName} 正在帮你处理当前内容，你可以继续补充需求。`
      : assistantState === "waiting"
        ? `${assistantName} 正在等你下一句，随时可以继续。`
        : assistantState === "sleeping"
          ? `${assistantName} 目前未连接，恢复连接后就可以继续。`
          : assistantState === "done"
            ? `${assistantName} 刚刚完成上一轮处理，现在可以继续下一件事。`
            : `${assistantName} 正在旁边待命，随时准备开始。`;

  return html`
    <section class="discover-chat__status-card">
      <div class="discover-chat__status-head">
        <div class="discover-chat__status-title">${assistantName} 状态</div>
        <div class="discover-chat__status-pill">${badgeCopy}</div>
      </div>
      <div class="discover-chat__status-copy">${bodyCopy}</div>
    </section>
  `;
}

function resolveAssistantWorkLabel(
  state: AppViewState,
  assistantName: string,
  assistantState: DiscoverAssistantState,
  activeApproval: ExecApprovalRequest | null,
) {
  if (assistantState === "working") {
    return "正在处理当前对话";
  }
  if (assistantState === "waiting") {
    if (activeApproval) {
      return `等待你确认：${resolveApprovalSummary(activeApproval)}`;
    }
    return state.chatMessage.trim() ? `等待你继续：${state.chatMessage.trim()}` : "等待你继续输入";
  }
  if (assistantState === "sleeping") {
    return `${assistantName} 正在等待连接恢复`;
  }
  if (assistantState === "done") {
    return "上一轮内容已处理完成";
  }
  return "当前没有进行中的处理";
}

function renderAssistantSidebar(props: {
  assistantAvatar: string;
  assistantName: string;
  assistantStatus: string;
  stateLabel: string;
  modelName: string;
  modelSource: string;
  activeWorkLabel: string;
  latestHandledLabel: string;
  latestCompletedLabel: string;
  connectionLabel: string;
  connectionDetail: string;
}) {
  const {
    assistantAvatar,
    assistantName,
    assistantStatus,
    stateLabel,
    modelName,
    modelSource,
    activeWorkLabel,
    latestHandledLabel,
    latestCompletedLabel,
    connectionLabel,
    connectionDetail,
  } = props;

  return html`
    <aside class="discover-chat__sidebar">
      <div class="discover-chat__sidebar-card discover-chat__sidebar-card--assistant">
        <div class="discover-chat__sidebar-agent">
          <img class="discover-chat__sidebar-avatar" src=${assistantAvatar} alt=${assistantName} />
          <div class="discover-chat__sidebar-copy">
            <div class="discover-chat__sidebar-name">${assistantName}</div>
            <div class="discover-chat__sidebar-status">${assistantStatus}</div>
          </div>
        </div>
      </div>

      <div class="discover-chat__sidebar-card">
        <div class="discover-chat__sidebar-title">当前状态</div>
        <div class="discover-chat__sidebar-list">
          <div class="discover-chat__sidebar-row">
            <span class="discover-chat__sidebar-label">状态</span>
            <span class="discover-chat__sidebar-value">${stateLabel}</span>
          </div>
          <div class="discover-chat__sidebar-row discover-chat__sidebar-row--stack">
            <span class="discover-chat__sidebar-label">正在处理</span>
            <span class="discover-chat__sidebar-value discover-chat__sidebar-value--text"
              >${activeWorkLabel}</span
            >
          </div>
        </div>
      </div>

      <div class="discover-chat__sidebar-card">
        <div class="discover-chat__sidebar-title">当前模型</div>
        <div class="discover-chat__sidebar-list">
          <div class="discover-chat__sidebar-row">
            <span class="discover-chat__sidebar-label">模型名称</span>
            <span class="discover-chat__sidebar-value">${modelName}</span>
          </div>
          <div class="discover-chat__sidebar-row">
            <span class="discover-chat__sidebar-label">模型来源</span>
            <span class="discover-chat__sidebar-value">${modelSource}</span>
          </div>
        </div>
      </div>

      <div class="discover-chat__sidebar-card">
        <div class="discover-chat__sidebar-title">最近动作</div>
        <div class="discover-chat__sidebar-list">
          <div class="discover-chat__sidebar-row discover-chat__sidebar-row--stack">
            <span class="discover-chat__sidebar-label">最近一次处理</span>
            <span class="discover-chat__sidebar-value discover-chat__sidebar-value--text"
              >${latestHandledLabel}</span
            >
          </div>
          <div class="discover-chat__sidebar-row discover-chat__sidebar-row--stack">
            <span class="discover-chat__sidebar-label">最近一次完成</span>
            <span class="discover-chat__sidebar-value discover-chat__sidebar-value--text"
              >${latestCompletedLabel}</span
            >
          </div>
        </div>
      </div>

      <div class="discover-chat__sidebar-card">
        <div class="discover-chat__sidebar-title">连接状态</div>
        <div class="discover-chat__sidebar-list">
          <div class="discover-chat__sidebar-row">
            <span class="discover-chat__sidebar-label">当前连接</span>
            <span class="discover-chat__sidebar-value">${connectionLabel}</span>
          </div>
          <div class="discover-chat__sidebar-row discover-chat__sidebar-row--stack">
            <span class="discover-chat__sidebar-label">连接说明</span>
            <span class="discover-chat__sidebar-value discover-chat__sidebar-value--text"
              >${connectionDetail}</span
            >
          </div>
        </div>
      </div>
    </aside>
  `;
}

function splitModelLabel(modelLabel: string): [string, string] {
  if (!modelLabel) {
    return ["未设置", "默认"];
  }
  const parts = modelLabel.split(" · ");
  if (parts.length < 2) {
    return [modelLabel, "默认"];
  }
  return [parts[0] || "未设置", parts[1] || "默认"];
}

function resolveLatestHandledLabel(
  currentSessionLabel: string | null,
  activeWorkLabel: string,
  assistantState: DiscoverAssistantState,
): string {
  if (assistantState === "working" || assistantState === "waiting") {
    return currentSessionLabel ? `${currentSessionLabel} · ${activeWorkLabel}` : activeWorkLabel;
  }
  return currentSessionLabel ? `${currentSessionLabel}` : "还没有最近处理内容";
}

function resolveLatestCompletedLabel(
  recentSessions: Array<{
    key: string;
    displayName?: string | null;
    label?: string | null;
    updatedAt?: number | null;
  }>,
): string {
  const latest = recentSessions[0];
  if (!latest) {
    return "还没有完成记录";
  }
  const label = latest.displayName || latest.label || latest.key;
  const time = latest.updatedAt ? formatRelativeTimestamp(latest.updatedAt) : "刚刚更新";
  return `${label} · ${time}`;
}

function resolveApprovalSummary(activeApproval: ExecApprovalRequest): string {
  if (activeApproval.kind === "plugin") {
    return activeApproval.pluginDescription?.trim() || activeApproval.pluginTitle || "请确认当前插件操作";
  }
  return (
    activeApproval.request.ask?.trim() ||
    activeApproval.request.command?.trim() ||
    "请确认当前操作"
  );
}

function resolveApprovalTitle(activeApproval: ExecApprovalRequest): string {
  if (activeApproval.kind === "plugin") {
    return activeApproval.pluginTitle || activeApproval.pluginId || "插件操作";
  }
  return activeApproval.request.ask?.trim() || "执行操作";
}
