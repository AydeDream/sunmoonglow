import { applyCssProps, setCssTextSafe, setSafeHtml } from "./utils/safe-dom";
import { Notice } from "obsidian";
import { sunMoonLogoSvg } from "./brand-logo";
import { getPlanDisplayName, type LicenseManager, type LicenseCheckResult } from "./license-manager";

export function renderActivationCard(
  containerEl: HTMLElement,
  licenseManager: LicenseManager,
  validity: LicenseCheckResult,
  onActivatedSuccess: () => void
): void {
  containerEl.empty();
  containerEl.classList.add("riyue-activation-wrapper");

  const deviceId = licenseManager.getDeviceId();

  // 包装容器：使用米香暖色与点阵栅格
  const wrapper = containerEl.createDiv({ cls: "riyue-activation-screen" });
  setCssTextSafe(wrapper, `
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100%;
    width: 100%;
    padding: 30px 20px;
    background-color: #faf7ee;
    background-image: radial-gradient(#d8cfc0 1.2px, transparent 1.2px);
    background-size: 18px 18px;
    box-sizing: border-box;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", sans-serif;
  `);

  // 核心卡片 (组件化温润手账微质感：1px 暖细边 + 柔和弥散底影，无黑色硬阴影)
  const card = wrapper.createDiv({ cls: "riyue-activation-card glow-card" });
  card.dataset.variant = "page";
  card.dataset.hover = "none";
  setCssTextSafe(card, `
    background: #fffdf9;
    border: 1px solid #d8cdb8;
    border-radius: 20px;
    box-shadow: 0 8px 28px rgba(42, 35, 60, 0.06);
    width: 100%;
    max-width: 520px;
    padding: 36px 32px;
    box-sizing: border-box;
    color: #2a233c;
    text-align: center;
  `);

  // 1. 顶部 Header 与天体图标
  const header = card.createDiv({ cls: "activation-header" });
  setCssTextSafe(header, `margin-bottom: 22px; display: flex; flex-direction: column; align-items: center; gap: 10px;`);

  const logoWrapper = header.createDiv();
  setSafeHtml(logoWrapper, sunMoonLogoSvg("activation-card-logo", 60));

  const licData = licenseManager.getLicenseData();
  const planName = getPlanDisplayName(licData).name;
  const title = header.createEl("h1", { text: "日月同辉 · 正版授权激活" });
  setCssTextSafe(title, `
    margin: 4px 0 0;
    font-size: 22px;
    font-weight: 800;
    color: #2a233c;
    letter-spacing: -0.5px;
  `);

  const subtitle = header.createEl("p", {
    text: "沉浸式东方美学手账工作台 · 专注计划与知识沉淀"
  });
  setCssTextSafe(subtitle, `
    margin: 0;
    font-size: 12px;
    color: rgba(42, 35, 60, 0.7);
    line-height: 1.5;
  `);

  const svgIcon = (paths: string, size = 13, stroke = "currentColor") =>
    `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:0 0 auto;vertical-align:-2px;">${paths}</svg>`;

  const tagIconSvg = svgIcon(`<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7" stroke-width="2.6"/>`, 12);
  const calIconSvg = svgIcon(`<rect x="3" y="4" width="18" height="17" rx="2.5"/><line x1="8" y1="2.5" x2="8" y2="6"/><line x1="16" y1="2.5" x2="16" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>`, 12);
  const lockIconSvg = svgIcon(`<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>`, 12);
  const unlinkIconSvg = svgIcon(`<path d="M18.84 12.25l1.72-1.71a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M5.17 11.75l-1.71 1.71a5 5 0 0 0 7.07 7.07l1.71-1.71"/><line x1="8" y1="2" x2="8" y2="5"/><line x1="2" y1="8" x2="5" y2="8"/><line x1="16" y1="19" x2="16" y2="22"/><line x1="19" y1="16" x2="22" y2="16"/>`, 15);
  const alertIconSvg = svgIcon(`<circle cx="12" cy="12" r="9.5"/><line x1="12" y1="8" x2="12" y2="12.5"/><line x1="12" y1="16" x2="12.01" y2="16" stroke-width="2.5"/>`, 15);
  const clockIconSvg = svgIcon(`<circle cx="12" cy="12" r="9.5"/><polyline points="12 7 12 12 15.5 14"/>`, 15);
  const shieldIconSvg = svgIcon(`<path d="M12 2.5L4 6v6c0 5.25 3.4 9.74 8 11 4.6-1.26 8-5.75 8-11V6l-8-3.5z"/><path d="M9.5 12l2 2 3.5-4"/>`, 13);
  const sparkIconSvg = svgIcon(`<path d="M12 3l2.2 6.2L20.5 12l-6.3 2.8L12 21l-2.2-6.2L3.5 12l6.3-2.8L12 3z"/>`, 15, "#fde047");

  // 2. 权益胶囊标签栏
  const tagRow = card.createDiv();
  setCssTextSafe(tagRow, `
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    margin-bottom: 20px;
  `);
  const tags = [
    { icon: tagIconSvg, text: "多档正版授权", bg: "#fffbeb", color: "#b45309", border: "#fde68a" },
    { icon: calIconSvg, text: "3天 / 30天 / 365天", bg: "#f0fdf4", color: "#15803d", border: "#bbf7d0" },
    { icon: lockIconSvg, text: "一码支持 5 台设备", bg: "#f5f3ff", color: "#6d28d9", border: "#ddd6fe" },
  ];
  for (const tag of tags) {
    const span = tagRow.createSpan();
    setCssTextSafe(span, `
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      background: ${tag.bg};
      color: ${tag.color};
      border: 1px solid ${tag.border};
      line-height: 1.2;
    `);
    setSafeHtml(span, `${tag.icon}<span>${tag.text}</span>`);
  }

  const renderStatusBanner = (opts: { bg: string; border: string; color: string; icon: string; title: string; body: string }) => {
    const alertBox = card.createDiv();
    setCssTextSafe(alertBox, `
      background: ${opts.bg};
      border: 1.5px solid ${opts.border};
      color: ${opts.color};
      padding: 10px 13px;
      border-radius: 12px;
      font-size: 12px;
      margin-bottom: 16px;
      text-align: left;
      line-height: 1.5;
      display: flex;
      align-items: flex-start;
      gap: 8px;
    `);
    const iconWrap = alertBox.createSpan();
    setCssTextSafe(iconWrap, "margin-top:1px;flex:0 0 auto;display:inline-flex;");
    setSafeHtml(iconWrap, opts.icon);
    const textWrap = alertBox.createSpan();
    const titleEl = textWrap.createEl("b");
    titleEl.textContent = `${opts.title}：`;
    textWrap.appendChild(document.createTextNode(String(opts.body ?? "")));
  };

  // 若此前已有错误状态（如已冻结、解绑、已删除、已过期或设备不匹配），展示简洁提示条
  if (validity.message && (validity.message.includes("删除") || validity.message.includes("作废"))) {
    renderStatusBanner({
      bg: "#fff1f2", border: "#fda4af", color: "#9f1239",
      icon: alertIconSvg, title: "授权已作废",
      body: "当前授权码已失效，请更换新授权码激活。"
    });
  } else if (validity.reason === "DISABLED") {
    renderStatusBanner({
      bg: "#fff1f2", border: "#fda4af", color: "#9f1239",
      icon: alertIconSvg, title: "授权已冻结",
      body: "该授权码已被停用，如需恢复请联系作者。"
    });
  } else if (validity.reason === "UNBOUND") {
    renderStatusBanner({
      bg: "#fffbeb", border: "#fde68a", color: "#92400e",
      icon: unlinkIconSvg, title: "设备已解绑",
      body: "请重新输入授权码激活本设备。"
    });
  } else if (validity.reason === "EXPIRED") {
    renderStatusBanner({
      bg: "#fff1f2", border: "#fda4af", color: "#9f1239",
      icon: clockIconSvg, title: "授权已到期",
      body: `${planName}已于 ${validity.expiresAt || "此前"} 到期，输入新授权码即可续费。`
    });
  } else if (validity.reason === "DEVICE_MISMATCH") {
    renderStatusBanner({
      bg: "#fff1f2", border: "#fda4af", color: "#9f1239",
      icon: alertIconSvg, title: "设备不匹配",
      body: "该授权码已绑定其他设备，请先在原设备解绑。"
    });
  } else if (validity.reason === "CORRUPTED") {
    renderStatusBanner({
      bg: "#fff1f2", border: "#fda4af", color: "#9f1239",
      icon: alertIconSvg, title: "校验未通过",
      body: "请重新输入授权码激活本设备。"
    });
  }

  // 3. 本机设备识别码栏目 (可一键复制)
  const devPrefix = String(deviceId || "").split("_")[0].toUpperCase();
  const isTabletDev = devPrefix === "IPAD";
  const isPhoneDev = devPrefix === "IPHONE" || devPrefix === "IOS" || devPrefix === "ANDROID" || devPrefix === "HUAWEI" || devPrefix === "AND";
  const deviceIconSvg = isTabletDev
    ? `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:0 0 auto;color:#2a233c;"><rect x="4" y="2.5" width="16" height="19" rx="2.5"/><line x1="12" y1="18" x2="12.01" y2="18" stroke-width="2.4"/></svg>`
    : isPhoneDev
      ? `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:0 0 auto;color:#2a233c;"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><line x1="12" y1="18" x2="12.01" y2="18" stroke-width="2.4"/></svg>`
      : `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:0 0 auto;color:#2a233c;"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 19h20"/></svg>`;
  const copyIconSvg = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
  const checkIconSvg = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#16a34a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

  const deviceBox = card.createDiv();
  setCssTextSafe(deviceBox, `
    background: #faf6ef;
    border: 1px solid #e7ddcb;
    border-radius: 10px;
    padding: 9px 12px;
    margin-bottom: 18px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
  `);
  const deviceLeft = deviceBox.createDiv();
  setCssTextSafe(deviceLeft, `display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1 1 auto;`);
  const devIconWrap = deviceLeft.createSpan();
  setCssTextSafe(devIconWrap, "display:inline-flex;flex:0 0 auto;");
  setSafeHtml(devIconWrap, deviceIconSvg);
  const devLabel = deviceLeft.createSpan({ text: "本机标识:" });
  setCssTextSafe(devLabel, "color: #2a233c; font-weight: 700; font-size: 12.5px; white-space: nowrap; flex-shrink: 0;");
  const devCode = deviceLeft.createEl("b", { text: String(deviceId || "") });
  setCssTextSafe(devCode, "font-family: monospace; font-size: 12.5px; font-weight: 700; color: #2a233c; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;");

  const copyDevBtn = deviceBox.createEl("button", { attr: { type: "button", title: "复制本机标识", "aria-label": "复制本机标识" } });
  setSafeHtml(copyDevBtn, copyIconSvg);
  setCssTextSafe(copyDevBtn, `
    flex: 0 0 28px;
    width: 28px;
    height: 28px;
    padding: 0;
    background: #ffffff;
    color: #2a233c;
    border: 1px solid rgba(42, 35, 60, 0.26);
    border-radius: 7px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  `);
  copyDevBtn.onclick = async () => {
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(deviceId);
        copied = true;
      }
    } catch (_) {}
    if (!copied) {
      try {
        const ta = document.createElement("textarea");
        ta.value = deviceId;
        ta.setAttribute("readonly", "");
        setCssTextSafe(ta, "position:fixed;left:-9999px;top:0;opacity:0;");
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand("copy");
        ta.remove();
      } catch (_) {}
    }
    if (copied) {
      setSafeHtml(copyDevBtn, checkIconSvg);
      new Notice(`已复制本机标识: ${deviceId}`);
      window.setTimeout(() => { setSafeHtml(copyDevBtn, copyIconSvg); }, 1400);
    } else {
      new Notice("复制失败，请手动长按或选择复制本机标识");
    }
  };

  // 4. 输入框区（不自动回填真实授权码，仅展示 RYTH-XXXX-XXXX-XXXX 占位符）
  const inputSection = card.createDiv();
  setCssTextSafe(inputSection, `margin-bottom: 20px; text-align: left; display: flex; flex-direction: column; gap: 8px;`);

  const inputLabel = inputSection.createEl("label", { text: "请输入您的 16 位专属授权码" });
  setCssTextSafe(inputLabel, `
    display: block;
    font-size: 12.5px;
    font-weight: 700;
    line-height: 1.4;
    margin: 0;
    color: #2a233c;
  `);

  const inputEl = inputSection.createEl("input", {
    cls: "glow-input",
    type: "text",
    placeholder: "XXXX-XXXX-XXXX-XXXX"
  });
  inputEl.dataset.size = "md";
  inputEl.autocomplete = "off";
  setCssTextSafe(inputEl, `
    display: block;
    width: 100%;
    height: 44px;
    box-sizing: border-box;
    padding: 0 14px;
    margin: 0;
    border: 1px solid #d8cdb8;
    border-radius: 10px;
    font-family: monospace;
    font-size: 15px;
    font-weight: 700;
    color: #3a3226;
    background: #fdf9f1;
    text-transform: uppercase;
    outline: none;
    box-shadow: none;
    letter-spacing: 1px;
    transition: border-color 0.16s ease, box-shadow 0.16s ease;
  `);
  inputEl.onfocus = () => {
    applyCssProps(inputEl, { "border-color": "#f59e0b" });
    applyCssProps(inputEl, { "box-shadow": "0 0 0 3px rgba(245, 158, 11, 0.14)" });
  };
  inputEl.onblur = () => {
    applyCssProps(inputEl, { "border-color": "#d8cdb8" });
    applyCssProps(inputEl, { "box-shadow": "none" });
  };

  // 5. 提示信息占位区
  const msgBox = card.createDiv();
  setCssTextSafe(msgBox, `display: none; margin-bottom: 16px; font-size: 12px; text-align: left; padding: 10px 14px; border-radius: 10px;`);

  // 6. 操作按钮区 (组件化暖橙主按钮，无黑色硬阴影、无浮动)
  const btnRow = card.createDiv();
  setCssTextSafe(btnRow, `display: flex; flex-direction: column; gap: 10px;`);

  const activateBtn = btnRow.createEl("button", { cls: "gradient-glow-btn" });
  activateBtn.dataset.variant = "primary";
  activateBtn.dataset.size = "lg";
  activateBtn.dataset.particle = "off";
  setCssTextSafe(activateBtn, `
    width: 100%;
    height: 44px;
    padding: 0 16px;
    background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%);
    color: #ffffff;
    border: 1px solid transparent;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    box-shadow: none;
    transform: none;
    transition: filter 0.16s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  `);
  setSafeHtml(activateBtn, `${svgIcon(`<path d="M12 3l2.2 6.2L20.5 12l-6.3 2.8L12 21l-2.2-6.2L3.5 12l6.3-2.8L12 3z"/>`, 15, "#ffffff")}<span>立即激活正版授权</span>`);

  activateBtn.onmouseenter = () => {
    applyCssProps(activateBtn, { "filter": "brightness(1.04)" });
  };
  activateBtn.onmouseleave = () => {
    applyCssProps(activateBtn, { "filter": "none" });
  };

  // 7. 执行激活动作
  async function performActivation() {
    let rawVal = inputEl.value.trim().toUpperCase().replace(/[－—–]/g, "-");
    const matched = rawVal.match(/RYTH-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}/);
    if (matched) {
      rawVal = matched[0];
      inputEl.value = rawVal;
    }

    if (!rawVal) {
      showMsg("请输入您的专属授权码", "error");
      inputEl.focus();
      return;
    }

    activateBtn.disabled = true;
    applyCssProps(activateBtn, { "opacity": "0.7" });
    setSafeHtml(activateBtn, `<span>⏳</span><span>正在核验授权与到期日...</span>`);
    applyCssProps(msgBox, { "display": "none" });

    const result = await licenseManager.activate(rawVal);

    if (result.success) {
      showMsg(`🎉 ${result.message}（有效期至: ${result.expiresAt || "已解锁"}）`, "success");
      setSafeHtml(activateBtn, `<span>✅</span><span>已成功激活！正在解锁工作台...</span>`);
      applyCssProps(activateBtn, { "background": "#059669" });
      applyCssProps(activateBtn, { "color": "#ffffff" });

      // 1 秒后无缝淡入工作台
      window.setTimeout(() => {
        onActivatedSuccess();
      }, 1000);
    } else {
      activateBtn.disabled = false;
      applyCssProps(activateBtn, { "opacity": "1" });
      setSafeHtml(activateBtn, `${sparkIconSvg}<span>立即激活正版授权</span>`);
      showMsg(result.message, "error");
    }
  }

  function showMsg(text: string, type: "error" | "success") {
    applyCssProps(msgBox, { "display": "block" });
    if (type === "success") {
      applyCssProps(msgBox, { "background": "#ecfdf5" });
      applyCssProps(msgBox, { "color": "#065f46" });
      applyCssProps(msgBox, { "border": "1.5px solid #a7f3d0" });
      msgBox.innerText = text;
    } else {
      applyCssProps(msgBox, { "background": "#fff1f2" });
      applyCssProps(msgBox, { "color": "#9f1239" });
      applyCssProps(msgBox, { "border": "1.5px solid #fecdd3" });
      msgBox.innerText = `❌ ${text}`;
    }
  }

  activateBtn.onclick = performActivation;
  inputEl.onkeydown = (e) => {
    if (e.key === "Enter") performActivation();
  };

  // 8. 底部安全背书
  const footerNote = card.createDiv();
  setCssTextSafe(footerNote, `
    margin-top: 24px;
    padding-top: 14px;
    border-top: 1px dashed rgba(42, 35, 60, 0.15);
    font-size: 11px;
    color: rgba(42, 35, 60, 0.55);
    line-height: 1.5;
  `);
  setSafeHtml(footerNote, `
    <span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${shieldIconSvg}<b>纯本地优先保障：</b></span>所有日记、待办与笔记数据 100% 留存在本地 Vault 中，绝不上云。
  `);
}
