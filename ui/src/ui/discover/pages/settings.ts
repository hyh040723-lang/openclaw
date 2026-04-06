import { html } from "lit";
import type { AppViewState } from "../../app-view-state.ts";
import type { ConfigProps } from "../../views/config.ts";
import { renderConfig } from "../../views/config.ts";
import {
  resolveDiscoverAssistantAvatar,
  resolveDiscoverAssistantName,
  resolveDiscoverAssistantStatus,
} from "../profile.ts";

type DiscoverSettingsPageProps = {
  state: AppViewState;
  basePath: string;
  configView: ConfigProps;
};

export function renderDiscoverSettingsPage(props: DiscoverSettingsPageProps) {
  const { state, configView, basePath } = props;
  const assistantName = resolveDiscoverAssistantName(state);
  const assistantStatus = resolveDiscoverAssistantStatus(state);
  const avatar = resolveDiscoverAssistantAvatar(state, basePath);

  return html`
    <section class="discover-settings-page">
      <div class="discover-card-grid discover-card-grid--settings">
        <article class="discover-card discover-settings__editor-card">
          <div class="discover-settings__profile">
            <img class="discover-settings__avatar" src=${avatar} alt=${assistantName} />
            <div>
              <div class="discover-card__title">我的助手</div>
              <div class="discover-card__body">上传头像、改名字和状态语，让 Discover 更像你的专属助手。</div>
            </div>
          </div>

          <div class="discover-settings__fields">
            <label class="discover-settings__field">
              <span class="discover-settings__label">助手名字</span>
              <input
                class="discover-settings__input"
                type="text"
                maxlength="40"
                .value=${state.settings.discoverAssistantName ?? ""}
                placeholder="Discover"
                @input=${(event: Event) =>
                  updateDiscoverSetting(
                    state,
                    "discoverAssistantName",
                    (event.target as HTMLInputElement).value,
                  )}
              />
            </label>

            <label class="discover-settings__field">
              <span class="discover-settings__label">状态语</span>
              <textarea
                class="discover-settings__textarea"
                rows="3"
                maxlength="120"
                .value=${state.settings.discoverAssistantStatus ?? ""}
                placeholder="例如：随时准备帮你整理、执行和推进任务"
                @input=${(event: Event) =>
                  updateDiscoverSetting(
                    state,
                    "discoverAssistantStatus",
                    (event.target as HTMLTextAreaElement).value,
                  )}
              ></textarea>
            </label>

            <div class="discover-settings__upload-row">
              <label class="discover-settings__upload">
                <input
                  type="file"
                  accept="image/*"
                  @change=${async (event: Event) => {
                    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
                    const dataUrl = await fileToDataUrl(file);
                    if (!dataUrl) {
                      return;
                    }
                    updateDiscoverSetting(state, "discoverAssistantAvatar", dataUrl);
                    (event.target as HTMLInputElement).value = "";
                  }}
                />
                上传头像
              </label>
              <button
                type="button"
                class="btn btn--ghost"
                ?disabled=${!state.settings.discoverAssistantAvatar}
                @click=${() => updateDiscoverSetting(state, "discoverAssistantAvatar", "")}
              >
                恢复默认头像
              </button>
            </div>
          </div>

          <div class="discover-settings__preview">
            <div class="discover-settings__preview-title">实时预览</div>
            <div class="discover-settings__preview-card">
              <img class="discover-settings__avatar" src=${avatar} alt=${assistantName} />
              <div class="discover-chat__assistant-copy">
                <div class="discover-chat__assistant-name discover-settings__preview-name">
                  ${assistantName}
                </div>
                <div class="discover-chat__assistant-status">${assistantStatus}</div>
              </div>
            </div>
          </div>
        </article>

        <article class="discover-card">
          <div class="discover-card__title">模型</div>
          <div class="discover-card__body">默认模型和当前对话模型都可以在顶部快速切换。</div>
        </article>

        <article class="discover-card">
          <div class="discover-card__title">外观</div>
          <div class="discover-card__body">可切换明暗模式，后续继续接入更多外观和偏好设置。</div>
        </article>

        <article class="discover-card">
          <div class="discover-card__title">高级设置</div>
          <div class="discover-card__body">网关、原始配置、调试项先继续收在更深层。</div>
        </article>
      </div>

      <details class="discover-advanced">
        <summary>打开高级设置</summary>
        <div class="discover-advanced__body">${renderConfig(configView)}</div>
      </details>
    </section>
  `;
}

function updateDiscoverSetting(
  state: AppViewState,
  key: "discoverAssistantName" | "discoverAssistantStatus" | "discoverAssistantAvatar",
  value: string,
) {
  state.applySettings({
    ...state.settings,
    [key]: value.trim() ? value : undefined,
  });
}

async function fileToDataUrl(file: File | null): Promise<string | null> {
  if (!file) {
    return null;
  }
  return await new Promise<string | null>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}
