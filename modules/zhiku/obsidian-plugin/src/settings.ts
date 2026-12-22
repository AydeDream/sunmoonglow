import { App, Notice, PluginSettingTab, Setting } from "obsidian";
import { AISettings, BACKEND_PRESETS, chatCompletion, needsApiKey } from "./ai";
import type SecondBrainPlugin from "./main";

const KEY_PORTALS: Partial<Record<AISettings["backend"], { name: string; url: string; hint: string }>> = {
  deepseek: {
    name: "DeepSeek",
    url: "https://platform.deepseek.com/api_keys",
    hint: "登录后创建密钥，复制到上方。",
  },
  kimi: {
    name: "月之暗面 Kimi",
    url: "https://platform.moonshot.cn/console/api-keys",
    hint: "登录后在开放平台创建 API Key，复制到上方。",
  },
  doubao: {
    name: "火山方舟（豆包）",
    url: "https://console.volcengine.com/ark/region:ark+cn-beijing/apiKey",
    hint: "登录后创建 API Key；模型名可填控制台 Model ID 或推理接入点 ID（ep-...）。",
  },
  glm: {
    name: "智谱",
    url: "https://www.bigmodel.cn/usercenter/proj-mgmt/apikeys",
    hint: "登录后在 API Key 管理页创建密钥，复制到上方。",
  },
  hunyuan: {
    name: "腾讯 TokenHub",
    url: "https://console.cloud.tencent.com/tokenhub/apikey",
    hint: "登录后选择广州地域，创建密钥并复制到上方。",
  },
};

export class SecondBrainSettingTab extends PluginSettingTab {
  plugin: SecondBrainPlugin;

  constructor(app: App, plugin: SecondBrainPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    (containerEl as any)._riyueRerenderSettings = () => this.display();
    const merged = this.plugin as SecondBrainPlugin & { renderWorkbenchSettings?: (el: HTMLElement) => void };
    merged.renderWorkbenchSettings?.(containerEl);
    if (containerEl.dataset.riyueLicenseLocked === "1" || containerEl.dataset.riyueSettingsConsolidated === "1") return;
    const s = this.plugin.settings;
    const aiSection = containerEl.createDiv({ cls: "riyue-settings-box zhiku-ai-settings" });
    aiSection.dataset.moduleBox = "ai";
    // 设置页不在 .sb-root 内；只作用于本面板，避免主题样式影响提示的可见性。
    aiSection.createEl("style", { text: `
      .zhiku-ai-settings .zhiku-ai-key-guide { margin: 2px 0 12px; padding: 10px 14px; border-radius: 7px; background: #f7f2ec; color: #675449; line-height: 1.5; }
      .zhiku-ai-settings .zhiku-ai-key-guide a { color: #865d43; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
      .zhiku-ai-settings .zhiku-ai-provider-note { margin: 2px 0 12px; padding: 10px 14px; border-left: 3px solid #9a6c51; border-radius: 6px; background: #f7f2ec; color: #675449; line-height: 1.5; }
      .zhiku-ai-settings .zhiku-ai-advanced { margin-top: 14px; }
      .zhiku-ai-settings .zhiku-ai-advanced > summary { color: #865d43; cursor: pointer; font-weight: 600; list-style: none; }
      .zhiku-ai-settings .zhiku-ai-advanced > summary::-webkit-details-marker { display: none; }
      .zhiku-ai-settings .zhiku-ai-advanced input[type="text"] { width: min(42vw, 420px); }
      .zhiku-ai-settings .zhiku-ai-status:not(:empty) { display: block; margin: 8px 0 20px; padding: 13px 16px; border: 1px solid #d9c9bb; border-left: 4px solid #9a6c51; border-radius: 9px; background: #f8f4ee; color: #58483c; font-weight: 600; line-height: 1.5; }
      .zhiku-ai-settings .zhiku-ai-status.is-success { border-color: #9eb39c; border-left-color: #58785d; background: #f0f7ef; color: #34543b; }
      .zhiku-ai-settings .zhiku-ai-status.is-error { border-color: #d6a598; border-left-color: #aa4936; background: #fff1ec; color: #923c2c; }
    ` });
    const aiHeader = aiSection.createDiv({ cls: "riyue-box-header" });
    const aiTitleEl = aiHeader.createEl("h2", { cls: "riyue-box-title" });
    aiTitleEl.style.display = "flex";
    aiTitleEl.style.alignItems = "center";
    aiTitleEl.innerHTML = `<span style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:7px;background:#fef3c7;border:1.2px solid rgba(180,83,9,0.28);color:#b45309;flex:0 0 auto;margin-right:8px;"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.1 5.9L20 11l-5.9 2.1L12 19l-2.1-5.9L4 11l5.9-2.1L12 3z"/><path d="M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16z"/></svg></span><span>智慧书房 · AI 接入设置</span>`;
    aiHeader.createEl("p", {
      text: "选择用于拆书和智能对话的大语言模型服务，填写 API Key 后测试连接。",
      cls: "riyue-box-desc",
    });

    let statusEl: HTMLElement | null = null;
    const markUntested = () => {
      if (!statusEl) return;
      statusEl.className = "zhiku-ai-status";
      statusEl.textContent = "配置已更改，请重新测试连接。";
    };

    new Setting(aiSection)
      .setName("模型服务")
      .setDesc("拆书、能力训练和智囊团共用此配置。")
      .addDropdown((dd) => {
        (Object.keys(BACKEND_PRESETS) as Array<keyof typeof BACKEND_PRESETS>).forEach((k) => {
          if (k !== "ollama") dd.addOption(k, BACKEND_PRESETS[k].label);
        });
        dd.setValue(s.backend).onChange(async (v) => {
          const kind = v as AISettings["backend"];
          const preset = BACKEND_PRESETS[kind];
          s.backendApiKeys = { ...s.backendApiKeys, [s.backend]: s.apiKey };
          s.backend = kind;
          s.baseUrl = preset.baseUrl;
          s.model = preset.model;
          s.apiKey = s.backendApiKeys[kind] || "";
          await this.plugin.saveSettings();
          (window as any).__riyueActiveSettingsTab = "ai";
          this.display();
        });
      });

    const addBaseUrl = (target: HTMLElement) => {
      new Setting(target)
        .setName("接口地址")
        .setDesc(s.backend === "ollama" ? "本地 Ollama 服务地址。" : s.backend === "openai" ? "本机 Ollama 可填 http://localhost:11434/v1；其他服务填写兼容接口根地址。" : "已按所选服务自动填写，通常无需查找或修改。")
        .addText((t) => t
          .setPlaceholder(BACKEND_PRESETS[s.backend].baseUrl)
          .setValue(s.baseUrl)
          .onChange(async (v) => {
            s.baseUrl = v.trim();
            markUntested();
            await this.plugin.saveSettings();
          }));
    };
    const addModel = (target: HTMLElement, desc: string) => {
      new Setting(target)
        .setName("模型")
        .setDesc(desc)
        .addText((t) => t
          .setPlaceholder(BACKEND_PRESETS[s.backend].model)
          .setValue(s.model)
          .onChange(async (v) => {
            s.model = v.trim();
            markUntested();
            await this.plugin.saveSettings();
          }));
    };

    if (s.backend === "openai" || s.backend === "ollama") addBaseUrl(aiSection);

    if (BACKEND_PRESETS[s.backend].needsKey) {
      let keyInput: HTMLInputElement;
      new Setting(aiSection)
        .setName("API Key（服务商密钥）")
        .setDesc(s.backend === "openai" ? "本机接口可留空；云端接口填写服务商密钥。密钥保存在当前 vault 的插件配置中。" : "从下方官方网页获取后粘贴到这里。密钥保存在当前 vault 的插件配置中。")
        .addText((t) => {
          keyInput = t.inputEl;
          keyInput.type = "password";
          keyInput.autocomplete = "off";
          keyInput.spellcheck = false;
          t.setPlaceholder("输入 API Key")
            .setValue(s.apiKey)
            .onChange(async (v) => {
              s.apiKey = v.trim();
              s.backendApiKeys = { ...s.backendApiKeys, [s.backend]: s.apiKey };
              markUntested();
              await this.plugin.saveSettings();
            });
        })
        .addButton((b) => b.setButtonText("显示").onClick(() => {
          const visible = keyInput.type === "password";
          keyInput.type = visible ? "text" : "password";
          b.setButtonText(visible ? "隐藏" : "显示");
        }))
        .addButton((b) => b.setButtonText("更换").onClick(() => {
          keyInput.focus();
          keyInput.select();
        }));
      const portal = KEY_PORTALS[s.backend];
      if (portal) {
        const guide = aiSection.createEl("p", { cls: "zhiku-ai-key-guide" });
        const link = guide.createEl("a", { text: `去 ${portal.name} 官方网页获取 API Key`, href: portal.url });
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        guide.createSpan({ text: `  ${portal.hint}` });
      }
      if (s.backend === "hunyuan") {
        aiSection.createEl("p", {
          text: "混元需使用腾讯 TokenHub 的 API Key；旧混元平台的密钥不能通用。默认接口为广州地域。",
          cls: "zhiku-ai-provider-note",
        });
      }
    }

    if (s.backend === "glm") {
      new Setting(aiSection)
        .setName("模型")
        .setDesc("选择 GLM 模型，或填写自定义模型名。")
        .addDropdown((dd) => dd
          .addOption("glm-5.3", "GLM 5.3")
          .addOption("glm-5.3-flash", "GLM 5.3 Flash")
          .addOption("custom", "自定义模型")
          .setValue(["glm-5.3", "glm-5.3-flash"].includes(s.model) ? s.model : "custom")
          .onChange(async (v) => {
            s.model = v === "custom" ? "" : v;
            await this.plugin.saveSettings();
            this.display();
          }));
      if (!["glm-5.3", "glm-5.3-flash"].includes(s.model)) {
        addModel(aiSection, "填写你的 GLM 模型名。");
      }
    } else if (s.backend === "openai" || s.backend === "ollama") {
      addModel(aiSection, s.backend === "ollama" ? "填写已在 Ollama 下载的模型名。" : "填写接口支持的模型名；本机 Ollama 填已下载的模型名。");
    }

    if (s.backend !== "openai" && s.backend !== "ollama") {
      const advanced = aiSection.createEl("details", { cls: "zhiku-ai-advanced" });
      advanced.open = true;
      const summary = advanced.createEl("summary", { text: "高级设置 · 收起" });
      advanced.addEventListener("toggle", () => {
        summary.textContent = advanced.open ? "高级设置 · 收起" : "高级设置 · 展开";
      });
      addBaseUrl(advanced);
      if (s.backend !== "glm") addModel(advanced, "默认模型已填好，通常无需修改。");
    }

    const testRow = new Setting(aiSection)
      .setName("测试连接")
      .setDesc("确认当前模型服务能正常响应。")
      .addButton((b) =>
        b.setButtonText("测试连接").onClick(async () => {
          b.setButtonText("测试中…").setDisabled(true);
          statusEl!.className = "zhiku-ai-status";
          statusEl!.textContent = "正在连接模型服务…";
          const tested = { ...this.plugin.settings };
          try {
            if (!tested.baseUrl || !tested.model) throw new Error("请先填写接口地址和模型名。");
            if (needsApiKey(tested) && !tested.apiKey) {
              throw new Error(tested.backend === "hunyuan" ? "请填写腾讯 TokenHub 的 API Key；旧混元平台密钥不能使用。" : "请先填写当前模型服务的 API Key。");
            }
            const out = await chatCompletion(
              tested,
              [{ role: "user", content: "只回复两个字：正常" }],
              { maxTokens: 1024, connectionTest: true }
            );
            if (this.plugin.settings.backend !== tested.backend || this.plugin.settings.baseUrl !== tested.baseUrl ||
                this.plugin.settings.model !== tested.model || this.plugin.settings.apiKey !== tested.apiKey) {
              markUntested();
              return;
            }
            if (!out.trim()) throw new Error("模型没有返回内容，请检查模型名与接口地址。");
            statusEl!.className = "zhiku-ai-status is-success";
            statusEl!.textContent = "连接成功，模型已响应。";
          } catch (e) {
            const message = (e as Error)?.message || String(e);
            const safeMessage = tested.apiKey ? message.split(tested.apiKey).join("••••") : message;
            if (this.plugin.settings.backend !== tested.backend || this.plugin.settings.baseUrl !== tested.baseUrl ||
                this.plugin.settings.model !== tested.model || this.plugin.settings.apiKey !== tested.apiKey) {
              markUntested();
              return;
            }
            statusEl!.className = "zhiku-ai-status is-error";
            statusEl!.textContent = `连接失败。${safeMessage.slice(0, 240)}`;
          } finally {
            b.setButtonText("测试连接").setDisabled(false);
          }
        })
      );
    testRow.settingEl.addClass("zhiku-ai-test");
    statusEl = aiSection.createDiv({ cls: "zhiku-ai-status", attr: { role: "status", "aria-live": "polite" } });

    // 智慧书房 · 本地仓库融合设置（支持自定义双链导出目录 + 检索本地 .md 笔记范围）
    const fusionBox = containerEl.createDiv({ cls: "riyue-settings-box" });
    fusionBox.dataset.moduleBox = "ai";
    const fusionHeader = fusionBox.createDiv({ cls: "riyue-box-header" });
    const fusionTitleEl = fusionHeader.createEl("h2", { cls: "riyue-box-title" });
    fusionTitleEl.style.display = "flex";
    fusionTitleEl.style.alignItems = "center";
    fusionTitleEl.innerHTML = `<span style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:7px;background:#fef3c7;border:1.2px solid rgba(180,83,9,0.28);color:#b45309;flex:0 0 auto;margin-right:8px;"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg></span><span>智慧书房 · 本地仓库融合</span>`;
    fusionHeader.createEl("p", {
      text: "把智慧书房无缝接入你现有的 Obsidian 笔记库（如 I.P.A.R.A / 日记 / 工作日志），双链导出不打乱原目录，提问可自动结合你的本地笔记。",
    });

    new Setting(fusionBox)
      .setName("双链笔记导出目录")
      .setDesc("拆书生成的书籍、章节、知识点双链 .md 文件存放位置。默认「智库书籍」，可改为如：I.P.A.R.A/学习领域/资源/智库书籍")
      .addText((t) => t
        .setPlaceholder("智库书籍")
        .setValue(s.markdownExportDir || "")
        .onChange(async (value) => {
          s.markdownExportDir = value.trim();
          await this.plugin.saveSettings();
        }));

    new Setting(fusionBox)
      .setName("本地笔记检索目录（可选）")
      .setDesc("开启「关联本库笔记」提问时，限定从哪些目录检索你的 .md 笔记（多个目录用逗号分隔，例如：I.P.A.R.A）。留空则自动检索全库所有个人笔记。")
      .addText((t) => t
        .setPlaceholder("留空 = 全库个人笔记（如填：I.P.A.R.A）")
        .setValue(s.vaultNoteScopeDirs || "")
        .onChange(async (value) => {
          s.vaultNoteScopeDirs = value.trim();
          await this.plugin.saveSettings();
        }));

    const dataFolderBox = containerEl.createDiv({ cls: "riyue-settings-box" });
    dataFolderBox.dataset.moduleBox = "modules";
    const dataFolderHeader = dataFolderBox.createDiv({ cls: "riyue-box-header" });
    const dataFolderTitleEl = dataFolderHeader.createEl("h2", { cls: "riyue-box-title" });
    dataFolderTitleEl.style.display = "flex";
    dataFolderTitleEl.style.alignItems = "center";
    dataFolderTitleEl.innerHTML = `<span style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:7px;background:#fef3c7;border:1.2px solid rgba(180,83,9,0.28);color:#b45309;flex:0 0 auto;margin-right:8px;"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg></span><span>数据文件显示</span>`;
    new Setting(dataFolderBox)
      .setName("在左侧显示智库数据文件夹")
      .setDesc("默认只在文件列表隐藏「智库」文件夹。书籍、原文件和封面仍保存在当前 Vault，备份与同步方式不变。需要查看或手工备份时可随时打开。")
      .addToggle((toggle) => toggle
        .setValue(s.showLibraryDataFolder === true)
        .onChange(async (value) => {
          s.showLibraryDataFolder = value;
          this.plugin.applyLibraryDataFolderVisibility();
          await this.plugin.saveSettings();
        }));

    // 自动应用当前激活的设置分类卡片（例如保持在「智库 AI」），防止切换模型时重置为「全部」
    const currentActiveTab = (window as any).__riyueActiveSettingsTab || "all";
    const applyFilter = () => {
      const btns = containerEl.querySelectorAll<HTMLElement>(".riyue-nav-capsule-btn");
      btns.forEach((b) => {
        const isCurrent = b.dataset.tabId === currentActiveTab;
        b.classList.toggle("is-active", isCurrent);
      });
      const boxes = containerEl.querySelectorAll<HTMLElement>(".riyue-settings-box");
      boxes.forEach((box) => {
        const boxMod = box.dataset.moduleBox;
        if (currentActiveTab === "all" || boxMod === currentActiveTab) {
          box.style.display = "block";
        } else {
          box.style.display = "none";
        }
      });
    };
    applyFilter();
  }
}
