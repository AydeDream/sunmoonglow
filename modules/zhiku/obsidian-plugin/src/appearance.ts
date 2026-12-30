import { applyCssProps, setCssPropImportant, setSafeHtml } from "../../../../src/utils/safe-dom";
// 智库外观与书灵拖拽系统。网页端在 index.html 中保持同样的设置与交互。
export type Background =
  | "none"
  | "botanical"
  | "bamboo"
  | "watercolor"
  | "paper"
  | "starry"
  | "woven"
  | "contour"
  | "linen"
  | "dawn"
  | "rain"
  | "cloud"
  | "library"
  | "aurora"
  | "custom";

export type Appearance = {
  all: Background;
  home: Background;
  shelf: Background;
  strength: number;
  opacity: number;
  blur: number;
  allCustom: string;
  homeCustom: string;
  shelfCustom: string;
  homeOverride: boolean;
  shelfOverride: boolean;
  homeStrength: number;
  shelfStrength: number;
  homeOpacity: number;
  shelfOpacity: number;
  homeBlur: number;
  shelfBlur: number;
};

const KEY = "sb-appearance-v1";
const REMOVED_WALLPAPERS = new Set<Background>(["starry", "library", "aurora", "contour", "bamboo", "watercolor", "rain", "cloud"]);
const DEFAULT: Appearance = {
  all: "none",
  home: "none",
  shelf: "none",
  strength: 26,
  opacity: 90,
  blur: 0,
  allCustom: "",
  homeCustom: "",
  shelfCustom: "",
  homeOverride: false,
  shelfOverride: false,
  homeStrength: 26,
  shelfStrength: 26,
  homeOpacity: 90,
  shelfOpacity: 90,
  homeBlur: 0,
  shelfBlur: 0
};

const LABELS: Record<Background, string> = {
  none: "纯色极简",
  botanical: "植物蔓藤",
  bamboo: "清幽竹影",
  watercolor: "烟岚水墨",
  paper: "古卷宣香",
  starry: "浩瀚星图",
  woven: "瑞彩祥云",
  contour: "层峦等高",
  linen: "亚麻书页",
  dawn: "晨光窗影",
  rain: "雨落玻璃",
  cloud: "云岚轻影",
  library: "静谧书廊",
  aurora: "极光流彩",
  custom: "我的图片"
};

const SVG_BOTANICAL_URI = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="600" viewBox="0 0 1000 600"><defs><linearGradient id="botLeaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8ba87d" stop-opacity="0.75"/><stop offset="100%" stop-color="#5a7a50" stop-opacity="0.9"/></linearGradient><linearGradient id="botSoft" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a3c494" stop-opacity="0.55"/><stop offset="100%" stop-color="#6f9162" stop-opacity="0.75"/></linearGradient></defs><path d="M 45 600 C 65 480, 30 360, 75 240 C 100 135, 50 55, 60 0" fill="none" stroke="#68875c" stroke-width="3" opacity="0.65"/><path d="M 48 520 C 18 500, 14 468, 35 450 C 54 472, 60 505, 48 520 Z" fill="url(#botLeaf)"/><path d="M 58 455 C 90 440, 108 410, 94 388 C 70 405, 55 432, 58 455 Z" fill="url(#botSoft)"/><path d="M 40 385 C 10 368, 8 335, 30 318 C 46 340, 52 368, 40 385 Z" fill="url(#botLeaf)"/><path d="M 68 330 C 102 312, 115 285, 102 262 C 80 280, 68 308, 68 330 Z" fill="url(#botSoft)"/><path d="M 54 255 C 22 238, 20 205, 44 188 C 60 210, 68 238, 54 255 Z" fill="url(#botLeaf)"/><path d="M 82 198 C 118 180, 130 152, 118 130 C 94 148, 82 175, 82 198 Z" fill="url(#botSoft)"/><path d="M 58 125 C 28 108, 26 75, 50 58 C 66 80, 72 108, 58 125 Z" fill="url(#botLeaf)"/><path d="M 66 65 C 96 48, 106 24, 94 5 C 74 20, 66 46, 66 65 Z" fill="url(#botSoft)"/><path d="M 550 600 C 620 440, 560 280, 720 120 C 780 40, 880 10, 940 0" fill="none" stroke="#68875c" stroke-width="2.6" opacity="0.45"/><path d="M 565 500 C 610 478, 630 445, 610 422 C 585 440, 565 472, 565 500 Z" fill="url(#botLeaf)"/><path d="M 545 415 C 505 398, 485 365, 505 342 C 530 360, 552 392, 545 415 Z" fill="url(#botSoft)"/><path d="M 610 325 C 655 308, 675 275, 655 252 C 630 270, 610 302, 610 325 Z" fill="url(#botLeaf)"/><path d="M 595 235 C 550 218, 538 185, 562 162 C 588 180, 602 212, 595 235 Z" fill="url(#botSoft)"/><path d="M 700 145 C 750 128, 770 95, 750 72 C 722 90, 702 122, 700 145 Z" fill="url(#botLeaf)"/></svg>')}")`;
const SVG_BAMBOO_URI = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="600" viewBox="0 0 1000 600"><defs><linearGradient id="bamStem" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#557547"/><stop offset="50%" stop-color="#7a9e69"/><stop offset="100%" stop-color="#46633b"/></linearGradient><linearGradient id="bamLeaf1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7ca36b" stop-opacity="0.85"/><stop offset="100%" stop-color="#4a6d3c" stop-opacity="0.95"/></linearGradient><linearGradient id="bamLeaf2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#9fc28e" stop-opacity="0.6"/><stop offset="100%" stop-color="#648853" stop-opacity="0.75"/></linearGradient></defs><g opacity="0.82"><rect x="52" y="0" width="8" height="600" fill="url(#bamStem)" rx="2"/><line x1="50" y1="90" x2="62" y2="90" stroke="#3b5432" stroke-width="2.5"/><line x1="50" y1="180" x2="62" y2="180" stroke="#3b5432" stroke-width="2.5"/><line x1="50" y1="280" x2="62" y2="280" stroke="#3b5432" stroke-width="2.5"/><line x1="50" y1="390" x2="62" y2="390" stroke="#3b5432" stroke-width="2.5"/><line x1="50" y1="500" x2="62" y2="500" stroke="#3b5432" stroke-width="2.5"/><rect x="125" y="0" width="6" height="600" fill="url(#bamStem)" rx="1.5" transform="rotate(-1.2 125 300)"/><line x1="123" y1="120" x2="133" y2="120" stroke="#3b5432" stroke-width="2"/><line x1="122" y1="230" x2="132" y2="230" stroke="#3b5432" stroke-width="2"/><line x1="120" y1="350" x2="130" y2="350" stroke="#3b5432" stroke-width="2"/><line x1="118" y1="470" x2="128" y2="470" stroke="#3b5432" stroke-width="2"/><g transform="translate(56, 180)"><path d="M 0 0 C 15 -10, 32 -18, 55 -22 C 38 -12, 22 -4, 0 0 Z" fill="url(#bamLeaf1)"/><path d="M 0 0 C 22 -5, 45 -6, 68 -2 C 48 3, 28 4, 0 0 Z" fill="url(#bamLeaf2)"/><path d="M 0 0 C 18 8, 38 18, 52 30 C 35 20, 20 12, 0 0 Z" fill="url(#bamLeaf1)"/></g><g transform="translate(56, 390)"><path d="M 0 0 C 18 -12, 38 -20, 62 -24 C 44 -14, 25 -5, 0 0 Z" fill="url(#bamLeaf2)"/><path d="M 0 0 C 25 -6, 52 -6, 75 -1 C 52 5, 30 5, 0 0 Z" fill="url(#bamLeaf1)"/><path d="M 0 0 C 20 10, 42 22, 58 35 C 40 22, 22 14, 0 0 Z" fill="url(#bamLeaf2)"/></g><g transform="translate(126, 230)"><path d="M 0 0 C -15 -12, -35 -20, -58 -22 C -40 -12, -22 -4, 0 0 Z" fill="url(#bamLeaf1)"/><path d="M 0 0 C -22 -5, -46 -5, -70 0 C -50 4, -28 4, 0 0 Z" fill="url(#bamLeaf2)"/><path d="M 0 0 C 16 -8, 36 -12, 56 -10 C 38 -5, 20 -1, 0 0 Z" fill="url(#bamLeaf1)"/></g><g transform="translate(122, 470)"><path d="M 0 0 C 18 -10, 38 -16, 60 -18 C 42 -10, 24 -3, 0 0 Z" fill="url(#bamLeaf1)"/><path d="M 0 0 C 24 -4, 48 -3, 70 3 C 48 7, 28 6, 0 0 Z" fill="url(#bamLeaf2)"/></g><g transform="translate(820, 40)"><path d="M 0 0 C -40 20, -90 45, -150 65" fill="none" stroke="#557547" stroke-width="2.5"/><path d="M -150 65 C -180 50, -210 38, -240 32 C -215 45, -190 58, -150 65 Z" fill="url(#bamLeaf1)"/><path d="M -150 65 C -190 68, -230 75, -265 85 C -230 80, -195 74, -150 65 Z" fill="url(#bamLeaf2)"/><path d="M -150 65 C -175 80, -200 98, -225 120 C -200 100, -178 85, -150 65 Z" fill="url(#bamLeaf1)"/></g><g opacity="0.45" transform="translate(680, 260) rotate(24)"><path d="M 0 0 C 18 -6, 36 -8, 54 -4 C 36 2, 18 3, 0 0 Z" fill="url(#bamLeaf1)"/></g><g opacity="0.4" transform="translate(420, 380) rotate(-18)"><path d="M 0 0 C 16 -5, 34 -7, 50 -3 C 34 2, 18 2, 0 0 Z" fill="url(#bamLeaf2)"/></g></g></svg>')}")`;
const SVG_WATERCOLOR_URI = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="600" viewBox="0 0 1000 600"><defs><linearGradient id="inkMtn1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4e6659" stop-opacity="0.8"/><stop offset="65%" stop-color="#6f8779" stop-opacity="0.5"/><stop offset="100%" stop-color="#9bb0a4" stop-opacity="0"/></linearGradient><linearGradient id="inkMtn2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6d8478" stop-opacity="0.65"/><stop offset="70%" stop-color="#8fa397" stop-opacity="0.35"/><stop offset="100%" stop-color="#c1cec7" stop-opacity="0"/></linearGradient><linearGradient id="inkMtn3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#93a69b" stop-opacity="0.45"/><stop offset="100%" stop-color="#d4ddd8" stop-opacity="0"/></linearGradient><radialGradient id="mist1" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#f2efe9" stop-opacity="0.75"/><stop offset="100%" stop-color="#f2efe9" stop-opacity="0"/></radialGradient></defs><path d="M 180 340 C 320 220, 480 250, 640 180 C 780 120, 890 160, 1000 110 L 1000 480 L 180 480 Z" fill="url(#inkMtn3)"/><path d="M 80 420 C 240 280, 420 320, 580 240 C 740 160, 860 220, 1000 190 L 1000 560 L 80 560 Z" fill="url(#inkMtn2)"/><path d="M 0 600 L 0 260 C 45 230, 85 280, 120 240 C 155 200, 175 250, 210 320 C 240 370, 220 440, 270 480 C 310 510, 360 490, 420 540 C 460 570, 480 600, 480 600 Z" fill="url(#inkMtn1)"/><g transform="translate(130, 255)"><path d="M 0 0 C 15 -18, 38 -22, 58 -18 C 42 -10, 24 -4, 0 0 Z" fill="#3b4f44" opacity="0.85"/><path d="M 0 0 C 22 -6, 44 -4, 62 6 C 44 8, 24 6, 0 0 Z" fill="#3b4f44" opacity="0.85"/><path d="M 0 0 C -12 -15, -28 -20, -46 -16 C -32 -8, -18 -3, 0 0 Z" fill="#3b4f44" opacity="0.75"/><path d="M 0 0 C 6 12, 10 24, 8 36" stroke="#2c3d33" stroke-width="2.5" fill="none"/></g><ellipse cx="180" cy="420" rx="140" ry="45" fill="url(#mist1)"/><ellipse cx="550" cy="360" rx="220" ry="55" fill="url(#mist1)"/><g fill="#4e6659" opacity="0.65"><path d="M 450 130 Q 456 122, 464 125 Q 458 128, 450 130 Q 442 128, 436 125 Q 444 122, 450 130 Z"/><path d="M 480 145 Q 485 138, 492 141 Q 487 143, 480 145 Q 473 143, 468 141 Q 475 138, 480 145 Z"/><path d="M 515 136 Q 520 130, 526 132 Q 522 134, 515 136 Q 508 134, 504 132 Q 510 130, 515 136 Z"/></g><path d="M 280 520 C 440 505, 620 530, 800 515 C 880 508, 950 518, 1000 512" fill="none" stroke="#728c7c" stroke-width="1.2" opacity="0.35"/><path d="M 320 545 C 480 535, 660 555, 840 540 C 920 535, 970 542, 1000 538" fill="none" stroke="#728c7c" stroke-width="1" opacity="0.25"/></svg>')}")`;
const SVG_PAPER_URI = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="600" viewBox="0 0 1000 600"><defs><linearGradient id="sealRed" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#b64436" stop-opacity="0.6"/><stop offset="100%" stop-color="#963226" stop-opacity="0.75"/></linearGradient></defs><g opacity="0.7"><rect x="42" y="110" width="76" height="76" rx="10" fill="none" stroke="url(#sealRed)" stroke-width="3"/><rect x="48" y="116" width="64" height="64" rx="6" fill="none" stroke="url(#sealRed)" stroke-width="1.2" stroke-dasharray="6 2"/><g fill="url(#sealRed)"><path d="M 64 134 L 76 134 M 70 134 L 70 162 M 62 148 L 78 148" stroke="url(#sealRed)" stroke-width="2.2" stroke-linecap="round"/><path d="M 86 134 C 95 134, 98 140, 98 148 C 98 156, 94 162, 86 162 L 86 134 Z" fill="none" stroke="url(#sealRed)" stroke-width="2.2"/><circle cx="91" cy="148" r="2.5"/></g><rect x="880" y="55" width="54" height="54" rx="8" fill="none" stroke="url(#sealRed)" stroke-width="2.5"/><text x="907" y="88" fill="url(#sealRed)" font-family="serif" font-size="20" font-weight="bold" text-anchor="middle">藏</text><g transform="translate(130, 440)" opacity="0.32" stroke="#8e6f4a" fill="none"><circle cx="0" cy="0" r="85" stroke-width="1.5"/><circle cx="0" cy="0" r="68" stroke-width="0.8" stroke-dasharray="3 3"/><circle cx="0" cy="0" r="48" stroke-width="1.2"/><ellipse cx="0" cy="0" rx="85" ry="32" stroke-width="1" transform="rotate(28)"/><ellipse cx="0" cy="0" rx="85" ry="32" stroke-width="1" transform="rotate(-28)"/><line x1="-95" y1="0" x2="95" y2="0" stroke-width="1"/><line x1="0" y1="-95" x2="0" y2="95" stroke-width="1"/><circle cx="0" cy="0" r="3" fill="#8e6f4a"/></g><g stroke="#a5855e" stroke-width="1.2" fill="none" opacity="0.4"><path d="M 22 45 L 22 22 L 45 22"/><circle cx="22" cy="22" r="3" fill="#a5855e"/><path d="M 978 45 L 978 22 L 955 22"/><circle cx="978" cy="22" r="3" fill="#a5855e"/><path d="M 22 555 L 22 578 L 45 578"/><circle cx="22" cy="578" r="3" fill="#a5855e"/><path d="M 978 555 L 978 578 L 955 578"/><circle cx="978" cy="578" r="3" fill="#a5855e"/></g><g stroke="#9c7c56" stroke-width="0.7" opacity="0.25"><line x1="220" y1="120" x2="950" y2="120"/><line x1="220" y1="200" x2="950" y2="200"/><line x1="220" y1="280" x2="950" y2="280"/><line x1="220" y1="360" x2="950" y2="360"/><line x1="220" y1="440" x2="950" y2="440"/><line x1="220" y1="520" x2="950" y2="520"/></g></g></svg>')}")`;
const SVG_STARRY_URI = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="600" viewBox="0 0 1000 600"><defs><radialGradient id="nebula1" cx="30%" cy="35%" r="60%"><stop offset="0%" stop-color="#3b5980" stop-opacity="0.5"/><stop offset="60%" stop-color="#223652" stop-opacity="0.25"/><stop offset="100%" stop-color="#121b2b" stop-opacity="0"/></radialGradient><radialGradient id="nebula2" cx="80%" cy="65%" r="50%"><stop offset="0%" stop-color="#554472" stop-opacity="0.4"/><stop offset="60%" stop-color="#2a2e4d" stop-opacity="0.2"/><stop offset="100%" stop-color="#0f1422" stop-opacity="0"/></radialGradient><linearGradient id="starGlow" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#a8d0f5"/></linearGradient></defs><rect width="1000" height="600" fill="url(#nebula1)"/><rect width="1000" height="600" fill="url(#nebula2)"/><g transform="translate(100, 420)" opacity="0.38" stroke="#7e9dc4" fill="none"><circle cx="0" cy="0" r="75" stroke-width="1.2"/><circle cx="0" cy="0" r="55" stroke-width="0.8" stroke-dasharray="2 3"/><circle cx="0" cy="0" r="35" stroke-width="1"/><line x1="-85" y1="0" x2="85" y2="0" stroke-width="0.8"/><line x1="0" y1="-85" x2="0" y2="85" stroke-width="0.8"/><polygon points="0,-18 5,-5 18,0 5,5 0,18 -5,5 -18,0 -5,-5" fill="#a0c2ed" opacity="0.7"/></g><g stroke="#8eb8e6" stroke-width="1" stroke-dasharray="4 3" opacity="0.65" fill="none"><polyline points="75 90, 110 120, 95 165, 140 190, 165 240"/><polyline points="440 180, 500 160, 565 145, 635 140, 625 200, 710 190, 720 130"/></g><g fill="url(#starGlow)"><circle cx="75" cy="90" r="3.2"/><circle cx="110" cy="120" r="2.5"/><circle cx="95" cy="165" r="3"/><circle cx="140" cy="190" r="2.8"/><circle cx="165" cy="240" r="3.5"/><polygon points="165,232 167,238 173,240 167,242 165,248 163,242 157,240 163,238" fill="#fff"/><circle cx="440" cy="180" r="3.2"/><circle cx="500" cy="160" r="2.8"/><circle cx="565" cy="145" r="3"/><circle cx="635" cy="140" r="3.2"/><circle cx="625" cy="200" r="3"/><circle cx="710" cy="190" r="3.5"/><polygon points="710,181 712,188 719,190 712,192 710,199 708,192 701,190 708,188" fill="#fff"/><circle cx="720" cy="130" r="3.8"/><polygon points="720,120 723,127 730,130 723,133 720,140 717,133 710,130 717,127" fill="#fff"/></g><g fill="#ffffff" opacity="0.6"><circle cx="280" cy="80" r="1.5"/><circle cx="340" cy="240" r="2"/><circle cx="210" cy="310" r="1.8"/><circle cx="380" cy="420" r="1.5"/><circle cx="520" cy="320" r="1.8"/><circle cx="780" cy="280" r="2"/><circle cx="850" cy="110" r="1.5"/><circle cx="920" cy="220" r="1.8"/><circle cx="890" cy="380" r="2"/><circle cx="760" cy="460" r="1.5"/><circle cx="640" cy="490" r="1.8"/><circle cx="480" cy="520" r="2"/><circle cx="310" cy="540" r="1.5"/><circle cx="80" cy="310" r="1.5"/><circle cx="140" cy="40" r="1.2"/></g></svg>')}")`;
const SVG_WOVEN_URI = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="600" viewBox="0 0 1000 600"><defs><linearGradient id="cloudGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#c6a364" stop-opacity="0.65"/><stop offset="100%" stop-color="#9d7a3e" stop-opacity="0.8"/></linearGradient><linearGradient id="cloudSage" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8ba898" stop-opacity="0.6"/><stop offset="100%" stop-color="#5a7a69" stop-opacity="0.8"/></linearGradient></defs><g opacity="0.75"><g transform="translate(40, 190)"><path d="M 0 40 C 0 15, 25 0, 50 0 C 70 0, 88 12, 95 30 C 105 22, 122 24, 130 35 C 142 32, 155 40, 155 52 C 155 68, 138 75, 115 75 C 90 75, 75 62, 55 62 C 38 62, 28 72, 12 72 C 4 72, 0 62, 0 52 Z" fill="none" stroke="url(#cloudGold)" stroke-width="2.5"/><path d="M 25 45 C 32 35, 45 35, 52 42 C 58 48, 55 56, 45 56 C 36 56, 32 50, 35 45" fill="none" stroke="url(#cloudGold)" stroke-width="1.8"/><path d="M 68 38 C 76 28, 92 28, 100 36 C 106 44, 102 52, 90 52" fill="none" stroke="url(#cloudGold)" stroke-width="1.8"/></g><g transform="translate(680, 120)"><path d="M 0 45 C 0 20, 30 0, 60 0 C 85 0, 105 15, 115 35 C 128 26, 148 28, 158 42 C 172 38, 188 48, 188 62 C 188 80, 168 90, 140 90 C 110 90, 90 75, 68 75 C 46 75, 34 86, 15 86 C 5 86, 0 74, 0 62 Z" fill="none" stroke="url(#cloudSage)" stroke-width="2.5"/><path d="M 30 52 C 38 40, 55 40, 64 48 C 70 55, 66 65, 54 65" fill="none" stroke="url(#cloudSage)" stroke-width="1.8"/><path d="M 82 44 C 92 32, 110 32, 120 42 C 128 50, 122 60, 108 60" fill="none" stroke="url(#cloudSage)" stroke-width="1.8"/></g><g transform="translate(380, 380)"><path d="M 0 35 C 0 15, 22 0, 45 0 C 62 0, 78 10, 85 26 C 94 18, 108 20, 116 30 C 126 28, 138 35, 138 46 C 138 60, 122 66, 102 66 C 80 66, 68 55, 48 55 C 32 55, 24 64, 10 64 C 3 64, 0 54, 0 46 Z" fill="none" stroke="url(#cloudGold)" stroke-width="2.2"/></g><g transform="translate(0, 520)" stroke="#6a8778" stroke-width="1.4" fill="none" opacity="0.45"><path d="M 0 50 A 35 35 0 0 1 70 50 A 35 35 0 0 1 140 50 A 35 35 0 0 1 210 50 A 35 35 0 0 1 280 50 A 35 35 0 0 1 350 50 A 35 35 0 0 1 420 50 A 35 35 0 0 1 490 50 A 35 35 0 0 1 560 50 A 35 35 0 0 1 630 50 A 35 35 0 0 1 700 50 A 35 35 0 0 1 770 50 A 35 35 0 0 1 840 50 A 35 35 0 0 1 910 50 A 35 35 0 0 1 980 50"/><path d="M 35 50 A 35 35 0 0 1 105 50 A 35 35 0 0 1 175 50 A 35 35 0 0 1 245 50 A 35 35 0 0 1 315 50 A 35 35 0 0 1 385 50 A 35 35 0 0 1 455 50 A 35 35 0 0 1 525 50 A 35 35 0 0 1 595 50 A 35 35 0 0 1 665 50 A 35 35 0 0 1 735 50 A 35 35 0 0 1 805 50 A 35 35 0 0 1 875 50 A 35 35 0 0 1 945 50"/></g></g></svg>')}")`;
const SVG_CONTOUR_URI = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="600" viewBox="0 0 1000 600"><defs><linearGradient id="topoLine" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#5a766a" stop-opacity="0.65"/><stop offset="100%" stop-color="#7a968a" stop-opacity="0.45"/></linearGradient></defs><g fill="none" stroke="url(#topoLine)"><path d="M 0 180 C 40 160, 80 170, 110 200 C 150 240, 180 200, 220 230 C 350 320, 500 240, 650 180 C 800 120, 900 180, 1000 140" stroke-width="2"/><path d="M 0 220 C 50 195, 90 205, 120 235 C 160 275, 190 235, 230 265 C 360 355, 510 275, 660 215 C 810 155, 910 215, 1000 175" stroke-width="1.2"/><path d="M 0 260 C 60 230, 100 240, 130 270 C 170 310, 200 270, 240 300 C 370 390, 520 310, 670 250 C 820 190, 920 250, 1000 210" stroke-width="1.8"/><path d="M 0 300 C 70 265, 110 275, 140 305 C 180 345, 210 305, 250 335 C 380 425, 530 345, 680 285 C 830 225, 930 285, 1000 245" stroke-width="1.2"/><g transform="translate(100, 310)"><ellipse cx="0" cy="0" rx="75" ry="48" stroke-width="2"/><ellipse cx="0" cy="0" rx="58" ry="36" stroke-width="1.2"/><ellipse cx="0" cy="0" rx="42" ry="25" stroke-width="1.8"/><ellipse cx="0" cy="0" rx="26" ry="15" stroke-width="1.2"/><circle cx="0" cy="0" r="3" fill="#5a766a"/></g><g transform="translate(680, 260)"><ellipse cx="0" cy="0" rx="110" ry="65" stroke-width="2"/><ellipse cx="0" cy="0" rx="88" ry="50" stroke-width="1.2"/><ellipse cx="0" cy="0" rx="66" ry="36" stroke-width="1.8"/><ellipse cx="0" cy="0" rx="45" ry="24" stroke-width="1.2"/><ellipse cx="0" cy="0" rx="25" ry="13" stroke-width="1.8"/><circle cx="0" cy="0" r="3.5" fill="#5a766a"/></g><text x="180" y="278" font-family="monospace" font-size="9" fill="#5a766a" opacity="0.75" transform="rotate(22 180 278)">2400m</text><text x="795" y="222" font-family="monospace" font-size="9" fill="#5a766a" opacity="0.75" transform="rotate(-18 795 222)">3200m</text></g></svg>')}")`;

// 壁纸与选择卡共用同一张画，避免缩略图与实际效果不一致。
const artWallpaper = (base: string, drawing: string): string => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice"><rect width="1000" height="600" fill="${base}"/>${drawing}</svg>`)}")`;
const ART_WALLPAPERS: Partial<Record<Background, string>> = {
  // 暖茶：极低饱和暖米茶底色 + 远角极淡叶影，温润不发冷、不穿过文字区
  botanical: artWallpaper("#f4f2e8", '<defs><radialGradient id="teaGlow" cx="85%" cy="18%" r="55%"><stop offset="0%" stop-color="#e5e8d6" stop-opacity=".55"/><stop offset="100%" stop-color="#f4f2e8" stop-opacity="0"/></radialGradient><radialGradient id="teaBase" cx="12%" cy="88%" r="48%"><stop offset="0%" stop-color="#e8e3d0" stop-opacity=".42"/><stop offset="100%" stop-color="#f4f2e8" stop-opacity="0"/></radialGradient></defs><rect width="1000" height="600" fill="url(#teaGlow)"/><rect width="1000" height="600" fill="url(#teaBase)"/><g fill="none" stroke="#9aa88d" stroke-width="1.4" opacity=".16"><path d="M840 610C875 510 930 455 1015 390"/><ellipse cx="905" cy="495" rx="34" ry="11" transform="rotate(-38 905 495)"/></g>'),
  bamboo: artWallpaper("#f3f2e8", '<defs><radialGradient id="bamSoft" cx="86%" cy="20%" r="52%"><stop offset="0%" stop-color="#e4e8d8" stop-opacity=".5"/><stop offset="100%" stop-color="#f3f2e8" stop-opacity="0"/></radialGradient></defs><rect width="1000" height="600" fill="url(#bamSoft)"/>'),
  watercolor: artWallpaper("#f4f2ec", '<defs><radialGradient id="inkSoft" cx="80%" cy="22%" r="55%"><stop offset="0%" stop-color="#e7e4dc" stop-opacity=".48"/><stop offset="100%" stop-color="#f4f2ec" stop-opacity="0"/></radialGradient></defs><rect width="1000" height="600" fill="url(#inkSoft)"/>'),
  // 古卷：复古宣纸微纹 + 极淡四周边框与角落暗纹，古典书卷气不抢视线
  paper: artWallpaper("#f7f1e5", '<defs><radialGradient id="scrollGlow" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#fdf9f1" stop-opacity=".65"/><stop offset="100%" stop-color="#efe5d2" stop-opacity=".35"/></radialGradient></defs><rect width="1000" height="600" fill="url(#scrollGlow)"/><rect x="28" y="24" width="944" height="552" rx="10" fill="none" stroke="#bfa482" stroke-width="1" opacity=".22"/><g stroke="#c6ae8f" stroke-width="0.7" opacity=".12"><path d="M96 42v516M904 42v516"/></g>'),
  starry: artWallpaper("#142238", '<circle cx="700" cy="125" r="170" fill="#586684" opacity=".17"/><circle cx="260" cy="460" r="210" fill="#435c7a" opacity=".18"/><g fill="#f8efe0" opacity=".72"><circle cx="180" cy="150" r="3"/><circle cx="330" cy="95" r="2"/><circle cx="520" cy="290" r="3"/><circle cx="790" cy="375" r="2"/><circle cx="920" cy="120" r="3"/><circle cx="670" cy="210" r="2"/></g><path d="M180 150L330 95 520 290 670 210 920 120" fill="none" stroke="#d6c7aa" stroke-width="1.5" opacity=".32"/>'),
  // 琥珀：落日暖橘蜜桃微晕，温暖高级无杂乱线条
  woven: artWallpaper("#faf1e6", '<defs><radialGradient id="amberSun" cx="82%" cy="16%" r="52%"><stop offset="0%" stop-color="#f3cca0" stop-opacity=".42"/><stop offset="60%" stop-color="#f7dfc2" stop-opacity=".18"/><stop offset="100%" stop-color="#faf1e6" stop-opacity="0"/></radialGradient><radialGradient id="amberFloor" cx="15%" cy="92%" r="50%"><stop offset="0%" stop-color="#ebd1b4" stop-opacity=".34"/><stop offset="100%" stop-color="#faf1e6" stop-opacity="0"/></radialGradient></defs><rect width="1000" height="600" fill="url(#amberSun)"/><rect width="1000" height="600" fill="url(#amberFloor)"/>'),
  contour: artWallpaper("#f4f2ea", '<defs><radialGradient id="conSoft" cx="75%" cy="20%" r="55%"><stop offset="0%" stop-color="#e8e6da" stop-opacity=".45"/><stop offset="100%" stop-color="#f4f2ea" stop-opacity="0"/></radialGradient></defs><rect width="1000" height="600" fill="url(#conSoft)"/>'),
  // 月白：极浅暖调月白纸感，清透克制不发蓝
  linen: artWallpaper("#f6f4ef", '<defs><radialGradient id="moonGlow" cx="78%" cy="14%" r="48%"><stop offset="0%" stop-color="#ffffff" stop-opacity=".75"/><stop offset="100%" stop-color="#ece8df" stop-opacity=".22"/></radialGradient></defs><rect width="1000" height="600" fill="url(#moonGlow)"/><circle cx="840" cy="96" r="56" fill="#e9e4d9" opacity=".24"/>'),
  // 晨光：轻柔暖金晨曦光晕（比旧版更柔和，去掉底部深色重山块）
  dawn: artWallpaper("#faf3e8", '<defs><radialGradient id="dawnSun" cx="76%" cy="22%" r="46%"><stop offset="0%" stop-color="#f2cc9b" stop-opacity=".38"/><stop offset="65%" stop-color="#f6dec0" stop-opacity=".14"/><stop offset="100%" stop-color="#faf3e8" stop-opacity="0"/></radialGradient><linearGradient id="dawnMist" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#faf3e8" stop-opacity="0"/><stop offset="100%" stop-color="#ebdcc8" stop-opacity=".32"/></linearGradient></defs><rect width="1000" height="600" fill="url(#dawnSun)"/><rect width="1000" height="600" fill="url(#dawnMist)"/>'),
  rain: artWallpaper("#f5f3ee", '<defs><radialGradient id="rainSoft" cx="80%" cy="18%" r="52%"><stop offset="0%" stop-color="#eae7df" stop-opacity=".48"/><stop offset="100%" stop-color="#f5f3ee" stop-opacity="0"/></radialGradient></defs><rect width="1000" height="600" fill="url(#rainSoft)"/>'),
  cloud: artWallpaper("#f6f4ef", '<defs><radialGradient id="cloudSoft" cx="80%" cy="18%" r="52%"><stop offset="0%" stop-color="#eceae2" stop-opacity=".48"/><stop offset="100%" stop-color="#f6f4ef" stop-opacity="0"/></radialGradient></defs><rect width="1000" height="600" fill="url(#cloudSoft)"/>'),
  library: artWallpaper("#f5efe3", '<defs><radialGradient id="libSoft" cx="50%" cy="30%" r="60%"><stop offset="0%" stop-color="#fcf8ef" stop-opacity=".6"/><stop offset="100%" stop-color="#eadfcd" stop-opacity=".28"/></radialGradient></defs><rect width="1000" height="600" fill="url(#libSoft)"/>'),
  aurora: artWallpaper("#202b38", '<path d="M-60 265Q220 15 490 175T1060 80V295Q760 135 500 265T-60 370Z" fill="#87a69b" opacity=".33"/><path d="M-60 345Q280 110 535 255T1060 165V345Q780 240 520 355T-60 455Z" fill="#c4aa9a" opacity=".25"/><circle cx="820" cy="95" r="50" fill="#f7ecce" opacity=".55"/>')
};

const BACKGROUNDS: Record<Background, string> = {
  none: "none",
  botanical: ART_WALLPAPERS.botanical!,
  bamboo: ART_WALLPAPERS.bamboo!,
  watercolor: ART_WALLPAPERS.watercolor!,
  paper: ART_WALLPAPERS.paper!,
  starry: ART_WALLPAPERS.starry!,
  woven: ART_WALLPAPERS.woven!,
  contour: ART_WALLPAPERS.contour!,
  linen: ART_WALLPAPERS.linen!,
  dawn: ART_WALLPAPERS.dawn!,
  rain: ART_WALLPAPERS.rain!,
  cloud: ART_WALLPAPERS.cloud!,
  library: ART_WALLPAPERS.library!,
  aurora: ART_WALLPAPERS.aurora!,
  custom: "none"
};

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function readAppearance(): Appearance {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
    const valid = function(x: unknown): x is Background {
      return typeof x === "string" && x in LABELS && !REMOVED_WALLPAPERS.has(x as Background);
    };
    const legacy = !("all" in raw);
    const legacyAll = valid(raw.home) ? raw.home : DEFAULT.all;
    const all = valid(raw.all) ? raw.all : legacyAll;
    const legacyShelfOverride = valid(raw.shelf) && raw.shelf !== "none" && raw.shelf !== all;
    const validImage = (value: unknown): string => typeof value === "string" && value.startsWith("data:image/") ? value : "";
    return {
      all,
      home: valid(raw.home) ? raw.home : DEFAULT.home,
      shelf: valid(raw.shelf) ? raw.shelf : DEFAULT.shelf,
      strength: clamp(raw.strength, 0, 100, DEFAULT.strength),
      opacity: clamp(raw.opacity, 50, 100, DEFAULT.opacity),
      blur: clamp(raw.blur, 0, 24, DEFAULT.blur),
      allCustom: validImage(raw.allCustom || (legacy && (raw.homeCustom || raw.custom))),
      homeCustom: validImage(raw.homeCustom || raw.custom),
      shelfCustom: validImage(raw.shelfCustom || raw.custom),
      homeOverride: legacy ? false : raw.homeOverride === true,
      shelfOverride: legacy ? Boolean(legacyShelfOverride) : raw.shelfOverride === true,
      homeStrength: clamp(raw.homeStrength, 0, 100, DEFAULT.homeStrength),
      shelfStrength: clamp(raw.shelfStrength, 0, 100, DEFAULT.shelfStrength),
      homeOpacity: clamp(raw.homeOpacity, 50, 100, DEFAULT.homeOpacity),
      shelfOpacity: clamp(raw.shelfOpacity, 50, 100, DEFAULT.shelfOpacity),
      homeBlur: clamp(raw.homeBlur, 0, 24, DEFAULT.homeBlur),
      shelfBlur: clamp(raw.shelfBlur, 0, 24, DEFAULT.shelfBlur)
    };
  } catch (err) {
    return { ...DEFAULT };
  }
}

export function wallpaper(kind: Background, custom: string): string {
  if (kind === "custom" && custom) return `url("${custom}")`;
  return BACKGROUNDS[kind] || "none";
}

export function activeWallpaperName(root: HTMLElement): string {
  const state = readAppearance();
  const mode = root.getAttribute("data-mode");
  const area = mode === "home" && state.homeOverride ? "home" :
    (mode === "shelf" || mode === "book") && state.shelfOverride ? "shelf" : "all";
  return LABELS[state[area]];
}

export function activeWallpaperKind(root: HTMLElement): Background {
  const state = readAppearance();
  const mode = root.getAttribute("data-mode");
  return mode === "home" && state.homeOverride ? state.home :
    (mode === "shelf" || mode === "book") && state.shelfOverride ? state.shelf : state.all;
}

export function activeWallpaperPreview(root: HTMLElement): string {
  const state = readAppearance();
  const kind = activeWallpaperKind(root);
  if (kind === "custom") {
    const mode = root.getAttribute("data-mode");
    const area = mode === "home" && state.homeOverride ? "home" :
      (mode === "shelf" || mode === "book") && state.shelfOverride ? "shelf" : "all";
    return wallpaper("custom", state[`${area}Custom`]);
  }
  return THUMBS[kind];
}

export function selectQuickWallpaper(root: HTMLElement, kind: Background): void {
  const state = readAppearance();
  const preset: Record<string, [number, number, number]> = {
    none: [0, 95, 0], botanical: [38, 88, 4], bamboo: [36, 88, 4],
    watercolor: [40, 85, 6], dawn: [39, 89, 3], rain: [43, 86, 5]
  };
  if (!preset[kind]) return;
  state.all = kind;
  state.homeOverride = false;
  state.shelfOverride = false;
  [state.strength, state.opacity, state.blur] = preset[kind];
  localStorage.setItem(KEY, JSON.stringify(state));
  applyAppearance(root);
  root.dispatchEvent(new Event("sb-appearance-change"));
}

export function applyAppearance(root: HTMLElement): void {
  const state = readAppearance();
  const mode = root.getAttribute("data-mode");
  // 书籍详情及其阅读、学习、对话页都属于书架空间。
  const active: "all" | "home" | "shelf" = mode === "home" && state.homeOverride ? "home" : (mode === "shelf" || mode === "book") && state.shelfOverride ? "shelf" : "all";
  root.style.setProperty("--sb-wallpaper-active", wallpaper(state[active], state[`${active}Custom`]));
  const strength = active === "all" ? state.strength : state[`${active}Strength`];
  const opacity = active === "all" ? state.opacity : state[`${active}Opacity`];
  const blur = active === "all" ? state.blur : state[`${active}Blur`];
  root.style.setProperty("--sb-wallpaper-cover", `${100 - strength}%`);
  root.style.setProperty("--sb-wallpaper-opacity", String(strength / 100));
  root.style.setProperty("--sb-appearance-card-opacity", `${opacity}%`);
  root.style.setProperty("--sb-appearance-card-blur", `${blur}px`);
  setCssPropImportant(root, "--sb-appearance-card-backdrop", blur > 0 ? `blur(${blur}px)` : "none");
  root.removeAttribute("data-global-wallpaper");
  root.setAttribute("data-home-wallpaper", state.homeOverride ? state.home : state.all);
  root.setAttribute("data-shelf-wallpaper", state.shelfOverride ? state.shelf : state.all);
}

const THUMB_NONE = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="44" viewBox="0 0 100 44"><rect width="100" height="44" fill="#f6f3ed"/><path d="M50 12 L58 22 L50 32 L42 22 Z" fill="none" stroke="#a89984" stroke-width="1.5"/><circle cx="50" cy="22" r="2.5" fill="#a89984"/></svg>')}")`;

const THUMB_BOTANICAL = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="44" viewBox="0 0 100 44"><rect width="100" height="44" fill="#f3efe4"/><path d="M12 44 C20 30, 16 18, 30 8 C40 0, 52 10, 60 4" fill="none" stroke="#5d8050" stroke-width="2.4"/><path d="M15 36 C5 32, 6 24, 14 24 C18 29, 20 34, 15 36 Z" fill="#5a7d4d"/><path d="M22 26 C30 22, 34 14, 28 12 C24 18, 20 22, 22 26 Z" fill="#759b65"/><path d="M26 14 C18 10, 20 4, 28 5 C30 9, 31 12, 26 14 Z" fill="#5a7d4d"/><path d="M42 6 C50 2, 54 -4, 48 -5 C44 0, 40 4, 42 6 Z" fill="#759b65"/><path d="M70 44 C78 32, 85 24, 94 16" fill="none" stroke="#7a9e6b" stroke-width="1.8"/><path d="M75 32 C82 28, 86 22, 80 20 C76 24, 74 29, 75 32 Z" fill="#5a7d4d"/></svg>')}")`;

const THUMB_BAMBOO = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="44" viewBox="0 0 100 44"><rect width="100" height="44" fill="#edf4e9"/><line x1="26" y1="0" x2="26" y2="44" stroke="#557746" stroke-width="3.2"/><line x1="23" y1="16" x2="29" y2="16" stroke="#364e2c" stroke-width="2.5"/><line x1="23" y1="32" x2="29" y2="32" stroke="#364e2c" stroke-width="2.5"/><line x1="72" y1="0" x2="72" y2="44" stroke="#688c57" stroke-width="2.6"/><line x1="70" y1="22" x2="74" y2="22" stroke="#364e2c" stroke-width="2"/><path d="M26 16 C35 12, 45 10, 54 14 C45 16, 36 18, 26 16 Z" fill="#466639"/><path d="M26 16 C37 18, 48 24, 54 32 C44 27, 35 22, 26 16 Z" fill="#628551"/><path d="M72 22 C63 18, 54 16, 46 20 C54 22, 63 24, 72 22 Z" fill="#466639"/><path d="M72 22 C81 18, 90 16, 98 20 C90 22, 81 23, 72 22 Z" fill="#628551"/></svg>')}")`;

const THUMB_WATERCOLOR = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="44" viewBox="0 0 100 44"><rect width="100" height="44" fill="#f2eee8"/><path d="M0 44 L0 26 C12 20, 24 25, 36 18 C50 10, 64 20, 78 14 C88 10, 94 15, 100 12 L100 44 Z" fill="#5b7466" opacity="0.75"/><path d="M0 44 L0 32 C16 26, 32 30, 48 24 C62 18, 76 28, 100 20 L100 44 Z" fill="#3b4f44" opacity="0.9"/><ellipse cx="40" cy="34" rx="28" ry="6" fill="#f2eee8" opacity="0.85"/></svg>')}")`;

const THUMB_PAPER = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="44" viewBox="0 0 100 44"><rect width="100" height="44" fill="#f4ecdf"/><line x1="8" y1="12" x2="92" y2="12" stroke="#d5c3ab" stroke-width="1.2"/><line x1="8" y1="22" x2="92" y2="22" stroke="#d5c3ab" stroke-width="1.2"/><line x1="8" y1="32" x2="92" y2="32" stroke="#d5c3ab" stroke-width="1.2"/><rect x="14" y="9" width="23" height="25" rx="3.5" fill="none" stroke="#ba4738" stroke-width="2"/><rect x="17" y="12" width="17" height="19" rx="1.5" fill="none" stroke="#ba4738" stroke-width="0.9" stroke-dasharray="2 1"/><text x="25.5" y="26.5" fill="#ba4738" font-family="serif" font-size="12.5" font-weight="bold" text-anchor="middle">藏</text><circle cx="76" cy="22" r="12" fill="none" stroke="#a0805c" stroke-width="1.2" stroke-dasharray="2 2"/><ellipse cx="76" cy="22" rx="12" ry="5" fill="none" stroke="#a0805c" stroke-width="1" transform="rotate(25 76 22)"/></svg>')}")`;

const THUMB_STARRY = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="44" viewBox="0 0 100 44"><rect width="100" height="44" fill="#0f1624"/><ellipse cx="35" cy="20" rx="32" ry="18" fill="#2d4268" opacity="0.8"/><ellipse cx="75" cy="28" rx="26" ry="15" fill="#4a3765" opacity="0.7"/><polyline points="15 28, 28 20, 42 22, 54 14, 68 18" fill="none" stroke="#7ea7d8" stroke-width="1.2" stroke-dasharray="2 2"/><circle cx="15" cy="28" r="2" fill="#fff"/><circle cx="28" cy="20" r="2" fill="#fff"/><circle cx="42" cy="22" r="2" fill="#fff"/><circle cx="54" cy="14" r="2.5" fill="#fff"/><circle cx="68" cy="18" r="2.8" fill="#fff"/><polygon points="84,8 86,13 91,14 86,15 84,20 82,15 77,14 82,13" fill="#fff"/></svg>')}")`;

const THUMB_WOVEN = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="44" viewBox="0 0 100 44"><rect width="100" height="44" fill="#f5f0e6"/><g transform="translate(18, 5)" stroke="#b8934d" stroke-width="2" fill="none"><path d="M0 20 C0 10, 10 2, 20 2 C28 2, 34 8, 38 15 C44 12, 52 14, 55 20 C60 18, 66 22, 66 28 C66 34, 58 36, 48 36 C38 36, 32 30, 24 30 C16 30, 12 34, 6 34 C2 34, 0 30, 0 24 Z"/><path d="M12 22 C16 16, 24 16, 28 20 C30 24, 28 27, 22 27"/></g><path d="M0 38 Q12 32 25 38 T50 38 T75 38 T100 38" fill="none" stroke="#5a7d69" stroke-width="1.6"/></svg>')}")`;

const THUMB_CONTOUR = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="44" viewBox="0 0 100 44"><rect width="100" height="44" fill="#ecf3ee"/><path d="M-5 16 C15 10, 35 24, 60 14 C80 6, 95 18, 105 12" fill="none" stroke="#4d6f5f" stroke-width="1.6"/><path d="M-5 24 C18 18, 38 30, 62 22 C82 14, 95 24, 105 20" fill="none" stroke="#688c7b" stroke-width="1.3"/><ellipse cx="38" cy="24" rx="20" ry="12" fill="none" stroke="#4d6f5f" stroke-width="1.6"/><ellipse cx="38" cy="24" rx="12" ry="7" fill="none" stroke="#688c7b" stroke-width="1.3"/><ellipse cx="38" cy="24" rx="5" ry="3" fill="#4d6f5f"/><ellipse cx="80" cy="26" rx="16" ry="10" fill="none" stroke="#4d6f5f" stroke-width="1.3"/><text x="46" y="38" font-family="monospace" font-size="7" font-weight="bold" fill="#4d6f5f">2400m</text></svg>')}")`;

const THUMBS: Record<Background, string> = {
  none: THUMB_NONE,
  botanical: BACKGROUNDS.botanical,
  bamboo: BACKGROUNDS.bamboo,
  watercolor: BACKGROUNDS.watercolor,
  paper: BACKGROUNDS.paper,
  starry: BACKGROUNDS.starry,
  woven: BACKGROUNDS.woven,
  contour: BACKGROUNDS.contour,
  linen: BACKGROUNDS.linen,
  dawn: BACKGROUNDS.dawn,
  rain: BACKGROUNDS.rain,
  cloud: BACKGROUNDS.cloud,
  library: BACKGROUNDS.library,
  aurora: BACKGROUNDS.aurora,
  custom: "none"
};

const DESCRIPTORS: Record<Background, string> = {
  none: "素雅极简",
  botanical: "青藤生机",
  bamboo: "清幽虚心",
  watercolor: "远山如黛",
  paper: "金石宣香",
  starry: "深邃星瀚",
  woven: "云纹织锦",
  contour: "峰峦地貌",
  linen: "织物纹理",
  dawn: "柔和晨色",
  rain: "细雨朦胧",
  cloud: "云影舒卷",
  library: "书架光影",
  aurora: "夜色流光",
  custom: "本地相册"
};

export function openAppearance(root: HTMLElement, trigger: HTMLButtonElement): void {
  const existingBackdrop = root.querySelector(".sb-appearance-backdrop");
  if (existingBackdrop) existingBackdrop.remove();
  const existing = root.querySelector(".sb-appearance-box");
  if (existing) {
    existing.remove();
    return;
  }

  const state = readAppearance();
  let target: "all" | "home" | "shelf" = "all";

  const el = function(tag: string, cls: string, label?: string): HTMLElement {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (label) node.textContent = label;
    return node;
  };

  const box = document.createElement("section");
  box.className = "sb-appearance-box is-landscape-center";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-labelledby", "sb-appearance-title");

  let peekCapsule: HTMLElement | null = null;
  let peekShield: HTMLElement | null = null;

  const exitPeek = function(): void {
    if (box.classList.contains("is-peeking")) {
      box.classList.remove("is-peeking");
      if (peekCapsule) {
        peekCapsule.remove();
        peekCapsule = null;
      }
      peekShield?.remove();
      peekShield = null;
      peekBtn.textContent = "全景透视";
      peekBtn.title = "点击开启全景透视，沉浸品鉴全景艺术壁纸";
      statusTip.textContent = "更改后自动保存";
      document.removeEventListener("pointerdown", onGlobalPointerDownDuringPeek, true);
      document.removeEventListener("click", onGlobalClickDuringPeek, true);
    }
  };

  const onGlobalPointerDownDuringPeek = function(evt: PointerEvent): void {
    if ((evt.target as HTMLElement | null)?.closest(".sb-appearance-peek-capsule")) return;
    evt.preventDefault();
    evt.stopImmediatePropagation();
  };

  const onGlobalClickDuringPeek = function(evt: MouseEvent): void {
    if ((evt.target as HTMLElement | null)?.closest(".sb-appearance-peek-capsule")) return;
    evt.preventDefault();
    evt.stopImmediatePropagation();
  };

  const enterPeek = function(): void {
    if (!box.classList.contains("is-peeking")) {
      box.classList.add("is-peeking");
      peekBtn.textContent = "退出透视";
      peekBtn.title = "点击恢复外观工坊面板";
      statusTip.textContent = "全景透视中 · 点击顶部提示恢复工坊";

      if (!peekCapsule) {
        peekShield = el("div", "sb-appearance-peek-shield");
        root.appendChild(peekShield);
        peekCapsule = el("div", "sb-appearance-peek-capsule");
        const pText = el("span", "sb-peek-capsule-text", "正在预览壁纸");
        const pHint = el("span", "sb-peek-capsule-hint", "（按住可拖动，按 Esc 可退出）");
        const pBtn = el("button", "sb-peek-capsule-btn", "返回外观工坊") as HTMLButtonElement;
        pBtn.type = "button";
        pBtn.onclick = function(e: MouseEvent): void {
          e.stopPropagation();
          exitPeek();
        };

        peekCapsule.appendChild(pText);
        peekCapsule.appendChild(pHint);
        peekCapsule.appendChild(pBtn);

        peekCapsule.onclick = function(e: MouseEvent): void {
          e.stopPropagation();
          if (!peekCapsule?.dataset.justDragged) exitPeek();
        };

        root.appendChild(peekCapsule);
        mountFloatingDrag(peekCapsule, root, true);
      }

      setTimeout(function() {
        document.addEventListener("pointerdown", onGlobalPointerDownDuringPeek, true);
      }, 50);
    }
  };

  const togglePeek = function(): void {
    if (box.classList.contains("is-peeking")) {
      exitPeek();
    } else {
      enterPeek();
    }
  };

  const closeStudio = function(): void {
    exitPeek();
    box.remove();
    document.removeEventListener("keydown", onKeyDown);
  };

  const onKeyDown = function(evt: KeyboardEvent): void {
    if (evt.key === "Escape") {
      if (box.classList.contains("is-peeking")) {
        exitPeek();
      } else {
        closeStudio();
      }
    }
  };
  document.addEventListener("keydown", onKeyDown);

  // 1. 顶部栏：拖拽手柄、工坊标题、空间切换与全景透视
  const head = el("div", "sb-appearance-head");
  head.title = "按住此顶部栏可自由拖动工坊窗口";

  const dragHandle = el("div", "sb-appearance-drag-handle");
  const titleText = el("strong", "sb-appearance-title", "外观工坊");
  titleText.id = "sb-appearance-title";
  dragHandle.appendChild(titleText);
  head.appendChild(dragHandle);

  const tabs = el("div", "sb-appearance-tabs");
  head.appendChild(tabs);

  const headActions = el("div", "sb-appearance-head-actions");

  // 全景透视按钮
  const peekBtn = el("button", "sb-appearance-peek-btn", "全景透视") as HTMLButtonElement;
  peekBtn.type = "button";
  peekBtn.title = "点击开启全景透视，沉浸品鉴全景艺术壁纸";

  peekBtn.onclick = function(e: MouseEvent): void {
    e.stopPropagation();
    togglePeek();
  };

  const closeBtn = el("button", "sb-appearance-close-btn", "✕") as HTMLButtonElement;
  closeBtn.type = "button";
  closeBtn.title = "关闭外观工坊";
  closeBtn.onclick = closeStudio;

  headActions.appendChild(peekBtn);
  headActions.appendChild(closeBtn);
  head.appendChild(headActions);
  box.appendChild(head);

  // 2. 双栏主体
  const body = el("div", "sb-appearance-body");

  // 左栏：艺术壁纸画廊
  const mainPane = el("div", "sb-appearance-main-pane");
  const galleryHead = el("div", "sb-appearance-section-head");
  galleryHead.appendChild(el("span", "sb-appearance-section-lbl", "视觉艺术壁纸"));
  galleryHead.appendChild(el("span", "sb-appearance-section-sub", "选择壁纸，立即预览"));
  mainPane.appendChild(galleryHead);

  const options = el("div", "sb-appearance-options");
  mainPane.appendChild(options);
  body.appendChild(mainPane);

  // 右栏：质感微调
  const sidePane = el("div", "sb-appearance-side-pane");
  const sideHead = el("div", "sb-appearance-section-head");
  sideHead.appendChild(el("span", "sb-appearance-section-lbl", "画面质感"));
  sidePane.appendChild(sideHead);

  const settingsSec = el("div", "sb-appearance-settings");
  sidePane.appendChild(settingsSec);

  const customSec = el("div", "sb-appearance-custom-sec");
  sidePane.appendChild(customSec);

  body.appendChild(sidePane);
  box.appendChild(body);

  // 3. 底部状态与操作栏
  const foot = el("div", "sb-appearance-foot");
  const statusTip = el("span", "sb-appearance-foot-tip", "更改后自动保存");
  statusTip.setAttribute("role", "status");
  const resetBtn = el("button", "sb-appearance-reset", "恢复默认") as HTMLButtonElement;
  resetBtn.type = "button";
  foot.appendChild(statusTip);
  foot.appendChild(resetBtn);
  box.appendChild(foot);

  // 隐藏的本地文件输入
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "image/png,image/jpeg,image/webp";
  fileInput.hidden = true;
  box.appendChild(fileInput);

  root.appendChild(box);

  const commit = function(): boolean {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      applyAppearance(root);
      root.dispatchEvent(new Event("sb-appearance-change"));
      return true;
    } catch (e) {
      statusTip.textContent = "图片存储空间不足，请选用较小的图片。";
      return false;
    }
  };

  const getKind = (): Background => target === "all" || state[`${target}Override`] ? state[target] : state.all;
  const getCustom = (): string => target === "all" || state[`${target}Override`] ? state[`${target}Custom`] : state.allCustom;
  const getSetting = (key: "strength" | "opacity" | "blur"): number => {
    if (target === "all" || !state[`${target}Override`]) return state[key];
    const field = `${target}${key[0].toUpperCase()}${key.slice(1)}` as "homeStrength" | "shelfStrength" | "homeOpacity" | "shelfOpacity" | "homeBlur" | "shelfBlur";
    return state[field];
  };
  const ensureOverride = (): void => {
    if (target === "all" || state[`${target}Override`]) return;
    state[target] = state.all;
    state[`${target}Custom`] = state.allCustom;
    state[`${target}Strength`] = state.strength;
    state[`${target}Opacity`] = state.opacity;
    state[`${target}Blur`] = state.blur;
    state[`${target}Override`] = true;
  };
  const setSetting = (key: "strength" | "opacity" | "blur", value: number): void => {
    ensureOverride();
    if (target === "all") state[key] = value;
    else {
      const field = `${target}${key[0].toUpperCase()}${key.slice(1)}` as "homeStrength" | "shelfStrength" | "homeOpacity" | "shelfOpacity" | "homeBlur" | "shelfBlur";
      state[field] = value;
    }
  };

  const renderTabs = function(): void {
    tabs.replaceChildren();
    resetBtn.textContent = target === "all" ? "恢复默认" : "跟随全部页面";
    const modes: Array<["home" | "shelf", string]> = [
      ["home", "首页空间"],
      ["shelf", "书架空间"]
    ];
    const globalButton = el("button", "sb-appearance-tab", "全部页面") as HTMLButtonElement;
    globalButton.type = "button";
    globalButton.classList.toggle("is-active", target === "all");
    globalButton.onclick = function() { target = "all"; renderTabs(); renderOptions(); renderSliders(); renderCustomSec(); };
    tabs.appendChild(globalButton);
    modes.forEach(function([m, label]) {
      const b = el("button", "sb-appearance-tab", label) as HTMLButtonElement;
      b.type = "button";
      b.classList.toggle("is-active", target === m);
      b.onclick = function() {
        target = m;
        renderTabs();
        renderOptions();
        renderSliders();
        renderCustomSec();
      };
      tabs.appendChild(b);
    });
  };

  // 各主题预调的最佳和谐质感参数
  const HARMONY_DEFAULTS: Record<Background, { strength: number; opacity: number; blur: number }> = {
    none: { strength: 0, opacity: 95, blur: 0 },
    botanical: { strength: 38, opacity: 88, blur: 4 },
    bamboo: { strength: 36, opacity: 88, blur: 4 },
    watercolor: { strength: 40, opacity: 85, blur: 6 },
    paper: { strength: 38, opacity: 90, blur: 2 },
    starry: { strength: 48, opacity: 82, blur: 6 },
    woven: { strength: 35, opacity: 88, blur: 4 },
    contour: { strength: 36, opacity: 88, blur: 3 },
    linen: { strength: 42, opacity: 91, blur: 1 },
    dawn: { strength: 39, opacity: 89, blur: 3 },
    rain: { strength: 43, opacity: 86, blur: 5 },
    cloud: { strength: 38, opacity: 88, blur: 3 },
    library: { strength: 42, opacity: 90, blur: 3 },
    aurora: { strength: 50, opacity: 84, blur: 5 },
    custom: { strength: 40, opacity: 88, blur: 4 }
  };

  const renderOptions = function(): void {
    options.replaceChildren();
    const kinds: Background[] = [
      "none",
      "botanical",
      "bamboo",
      "watercolor",
      "dawn",
      "rain",
      "custom"
    ];
    const hasCustom = Boolean(getCustom());

    kinds.forEach(function(kind) {
      const card = el("button", "sb-appearance-option is-" + kind) as HTMLButtonElement;
      card.type = "button";
      card.classList.toggle("is-active", getKind() === kind);

      if (kind === "custom" && !hasCustom) {
        card.classList.add("is-empty-upload");
        const emptyIcon = el("div", "sb-appearance-upload-icon", "+");
        const emptyLbl = el("span", "sb-appearance-opt-lbl", "上传自定义");
        const emptySub = el("span", "sb-appearance-opt-sub", "本地照片/壁纸");
        card.appendChild(emptyIcon);
        card.appendChild(emptyLbl);
        card.appendChild(emptySub);
        card.onclick = function() {
          fileInput.click();
        };
      } else {
        const thumb = el("div", "sb-appearance-opt-thumb is-" + kind);
        if (kind === "custom") {
          thumb.style.backgroundImage = 'url("' + getCustom() + '")';
        } else {
          thumb.style.backgroundImage = THUMBS[kind] || BACKGROUNDS[kind];
        }
        card.appendChild(thumb);

        const lblRow = el("div", "sb-appearance-opt-info");
        const nameText = kind === "custom" ? "本地壁纸" : LABELS[kind];
        lblRow.appendChild(el("span", "sb-appearance-opt-lbl", nameText));
        card.appendChild(lblRow);

        card.onclick = function() {
          ensureOverride();
          state[target] = kind;
          if (target === "all") {
            state.homeOverride = false;
            state.shelfOverride = false;
          }
          const preset = HARMONY_DEFAULTS[kind];
          if (preset) {
            setSetting("strength", preset.strength);
            setSetting("opacity", preset.opacity);
            setSetting("blur", preset.blur);
          }
          commit();
          renderOptions();
          renderSliders();
          renderCustomSec();
          statusTip.textContent = "已应用「" + (kind === "custom" ? "本地壁纸" : LABELS[kind]) + "」· 实时同显";
        };
      }

      options.appendChild(card);
    });
  };

  const renderSliders = function(): void {
    settingsSec.replaceChildren();

    const makeSlider = function(
      label: string,
      key: "strength" | "opacity" | "blur",
      min: number,
      max: number,
      suffix: string,
      minTip: string,
      maxTip: string
    ): void {
      const row = el("div", "sb-appearance-slider-row");
      const headRow = el("div", "sb-appearance-slider-head");
      headRow.appendChild(el("span", "sb-appearance-slider-lbl", label));
      const valDisplay = el("b", "sb-appearance-slider-val", getSetting(key) + suffix);
      headRow.appendChild(valDisplay);
      row.appendChild(headRow);

      const input = document.createElement("input");
      input.type = "range";
      input.min = String(min);
      input.max = String(max);
      input.value = String(getSetting(key));
      input.style.setProperty("--sb-range-fill", `${((getSetting(key) - min) / (max - min)) * 100}%`);
      input.oninput = function() {
        setSetting(key, Number(input.value));
        valDisplay.textContent = getSetting(key) + suffix;
        input.style.setProperty("--sb-range-fill", `${((Number(input.value) - min) / (max - min)) * 100}%`);
        commit();
      };
      row.appendChild(input);

      const rangeTips = el("div", "sb-appearance-range-tips");
      rangeTips.appendChild(el("span", null, minTip));
      rangeTips.appendChild(el("span", null, maxTip));
      row.appendChild(rangeTips);

      settingsSec.appendChild(row);
    };

    makeSlider("壁纸清晰度", "strength", 0, 100, "%", "柔和", "鲜明");
    makeSlider("内容卡片", "opacity", 50, 100, "%", "轻透", "厚实");
    makeSlider("背景柔化", "blur", 0, 20, "px", "清晰", "柔雾");
  };

  const renderCustomSec = function(): void {
    customSec.replaceChildren();
    const customKey = `${target}Custom` as "allCustom" | "homeCustom" | "shelfCustom";
    const customImg = getCustom();

    if (customImg && getKind() === "custom") {
      const card = el("div", "sb-appearance-custom-bar");
      const info = el("span", "sb-appearance-custom-info", "本地图片");
      const actions = el("div", "sb-appearance-custom-actions");

      const changeBtn = el("button", "sb-appearance-text-btn", "更换") as HTMLButtonElement;
      changeBtn.type = "button";
      changeBtn.onclick = function() { fileInput.click(); };

      const removeBtn = el("button", "sb-appearance-text-btn is-danger", "移除") as HTMLButtonElement;
      removeBtn.type = "button";
      removeBtn.onclick = function() {
        ensureOverride();
        state[customKey] = "";
        state[target] = "none";
        if (target === "all") {
          state.homeOverride = false;
          state.shelfOverride = false;
        }
        setSetting("strength", 0);
        commit();
        renderOptions();
        renderSliders();
        renderCustomSec();
        statusTip.textContent = "已移除自定义图片。";
      };

      actions.appendChild(changeBtn);
      actions.appendChild(removeBtn);
      card.appendChild(info);
      card.appendChild(actions);
      customSec.appendChild(card);
    }
  };

  resetBtn.onclick = function(): void {
    if (target === "all") {
      state.all = "none";
      state.homeOverride = false;
      state.shelfOverride = false;
      state.strength = 0;
      state.opacity = 90;
      state.blur = 0;
    } else {
      state[`${target}Override`] = false;
    }
    commit();
    renderOptions();
    renderSliders();
    renderCustomSec();
    statusTip.textContent = target === "all" ? "已恢复全部页面默认外观。" : "已恢复继承全部页面外观。";
  };

  renderTabs();
  renderOptions();
  renderSliders();
  renderCustomSec();

  fileInput.onchange = function(): void {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    fileInput.value = "";
    if (file.size > 8 * 1024 * 1024) {
      statusTip.textContent = "图片过大，请选择 8MB 以内的图片。";
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = function(): void {
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      const maxDim = 1600;
      let width = image.width;
      let height = image.height;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) {
        statusTip.textContent = "图片解析失败。";
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const customKey = `${target}Custom` as "allCustom" | "homeCustom" | "shelfCustom";
      const previous = { ...state };
      ensureOverride();
      state[customKey] = canvas.toDataURL("image/webp", 0.82);
      state[target] = "custom";
      if (target === "all") {
        state.homeOverride = false;
        state.shelfOverride = false;
      }
      if (getSetting("strength") === 0) setSetting("strength", 40);

      if (!commit()) {
        Object.assign(state, previous);
      } else {
        statusTip.textContent = "壁纸已成功保存到当前设备。";
        renderOptions();
        renderCustomSec();
        renderSliders();
      }
    };
    image.onerror = function(): void {
      URL.revokeObjectURL(url);
      statusTip.textContent = "图片读取失败，请换一张重试。";
    };
    image.src = url;
  };

  // ---- 浮动卡片自由拖拽系统 ----
  let isBoxDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let boxOrigLeft = 0;
  let boxOrigTop = 0;
  let cachedMaxLeft = 0;
  let cachedMaxTop = 0;
  let rafId = 0;
  let dragX = 0;
  let dragY = 0;

  head.onpointerdown = function(event: PointerEvent) {
    const targetEl = event.target as HTMLElement | null;
    if (targetEl && (targetEl.closest("button") || targetEl.closest(".sb-appearance-tabs"))) return;
    if (event.button !== 0 && event.pointerType === "mouse") return;

    const rootRect = root.getBoundingClientRect();
    const boxRect = box.getBoundingClientRect();
    head.setPointerCapture(event.pointerId);
    isBoxDragging = true;
    head.classList.add("is-dragging");
    box.classList.add("is-dragging");
    box.classList.add("is-dragged");

    dragStartX = event.clientX;
    dragStartY = event.clientY;
    boxOrigLeft = boxRect.left - rootRect.left;
    boxOrigTop = boxRect.top - rootRect.top;
    cachedMaxLeft = Math.max(10, rootRect.width - boxRect.width - 12);
    cachedMaxTop = Math.max(10, rootRect.height - 70);

    box.style.setProperty("transform", `translate3d(${boxOrigLeft}px, ${boxOrigTop}px, 0)`, "important");
    setCssPropImportant(box, "right", "auto", "important");
    setCssPropImportant(box, "left", "0px", "important");
    setCssPropImportant(box, "top", "0px", "important");
    event.preventDefault();
  };

  head.onpointermove = function(event: PointerEvent) {
    if (!isBoxDragging) return;
    dragX = event.clientX - dragStartX;
    dragY = event.clientY - dragStartY;

    if (rafId) return;
    rafId = requestAnimationFrame(function() {
      rafId = 0;
      const targetLeft = Math.max(10, Math.min(cachedMaxLeft, boxOrigLeft + dragX));
      const targetTop = Math.max(10, Math.min(cachedMaxTop, boxOrigTop + dragY));

      box.style.setProperty("transform", `translate3d(${targetLeft}px, ${targetTop}px, 0)`, "important");
    });
  };

  const finishBoxDrag = function(event: PointerEvent) {
    if (!isBoxDragging) return;
    isBoxDragging = false;
    head.classList.remove("is-dragging");
    box.classList.remove("is-dragging");
    if (head.hasPointerCapture(event.pointerId)) {
      head.releasePointerCapture(event.pointerId);
    }
    if (rafId) cancelAnimationFrame(rafId);
    const finalLeft = Math.max(10, Math.min(cachedMaxLeft, boxOrigLeft + event.clientX - dragStartX));
    const finalTop = Math.max(10, Math.min(cachedMaxTop, boxOrigTop + event.clientY - dragStartY));
    box.style.setProperty("transform", `translate3d(${finalLeft}px, ${finalTop}px, 0)`, "important");
  };

  head.onpointerup = finishBoxDrag;
  head.onpointercancel = finishBoxDrag;
}


function mountFloatingDrag(element: HTMLElement, area: HTMLElement, clickToClose: boolean): void {
  let pointer = -1, startX = 0, startY = 0, left = 0, top = 0, moved = false;
  element.addEventListener("pointerdown", (event) => {
    if ((event.target as HTMLElement).closest("button")) return;
    pointer = event.pointerId;
    const rect = element.getBoundingClientRect(), parent = area.getBoundingClientRect();
    left = rect.left - parent.left; top = rect.top - parent.top;
    startX = event.clientX; startY = event.clientY; moved = false;
    element.setPointerCapture(pointer);
  });
  element.addEventListener("pointermove", (event) => {
    if (event.pointerId !== pointer) return;
    if (!moved && Math.hypot(event.clientX - startX, event.clientY - startY) < 4) return;
    moved = true;
    const bounds = area.getBoundingClientRect();
    element.style.setProperty("left", `${Math.max(8, Math.min(bounds.width - element.offsetWidth - 8, left + event.clientX - startX))}px`, "important");
    element.style.setProperty("top", `${Math.max(8, Math.min(bounds.height - element.offsetHeight - 8, top + event.clientY - startY))}px`, "important");
    element.classList.add("is-dragged");
  });
  element.addEventListener("pointerup", (event) => {
    if (event.pointerId !== pointer) return;
    pointer = -1;
    if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
    if (moved && clickToClose) element.dataset.justDragged = "true";
    setTimeout(() => { delete element.dataset.justDragged; }, 0);
  });
}

// ---- 书灵拖拽与点击：自适应父容器，零顿挫，零跳变，彻底杜绝滑动 ----
export type PetAsk = (system: string, question: string, maxTokens?: number) => Promise<string | null>;
export type PetReadingContext = { bookId: string; bookTitle: string; chapterTitle: string; summary: string; points: string[]; sourceLabel?: string; originalExcerpt?: string };
export type PetTurn = { question: string; chapterTitle: string; diagnosis: string; mindset: string; action: string; local: boolean; timestamp: number };
export type PetMemoryAdapter = { load: (bookId: string) => PetTurn[]; save: (reading: PetReadingContext, turn: PetTurn) => void };

type PetStyle = { preset: string; symbol: string; color: string; background: string; art?: string; baseArt?: string; size?: number; aura?: boolean; motion?: "still" | "breathe" | "float" };
const PET_STYLE_KEY = "sb-pet-style-v1";
const PET_STYLES: Array<PetStyle & { name: string }> = [
  { preset: "book", name: "纸页伙伴", symbol: "", color: "#93654b", background: "#f6efe6" },
  { preset: "light", name: "晚读灯", symbol: "", color: "#ad754a", background: "#fff2dc" },
  { preset: "leaf", name: "新叶", symbol: "", color: "#597e66", background: "#eaf3e9" },
  { preset: "star", name: "星屿", symbol: "", color: "#6576a1", background: "#edf0fa" },
  { preset: "moon", name: "月读", symbol: "", color: "#807098", background: "#f1edf7" },
  { preset: "tea", name: "茶时", symbol: "", color: "#98785f", background: "#f6ede4" },
  { preset: "fox", name: "灵狐", symbol: "", color: "#b3755a", background: "#f8ede4" },
  { preset: "whale", name: "鲸歌", symbol: "", color: "#668b9c", background: "#eaf2f4" }
];

const PET_ART: Record<string, string> = {};
// 保留纸页伙伴原貌，其余七款选用轮廓清楚、色彩各异的造型。
const petSvg = (drawing: string): string => `<svg viewBox="0 0 64 64" aria-hidden="true">${drawing}</svg>`;
const spiritFace = (x: number, y: number): string => `<g class="face"><circle cx="${x - 4}" cy="${y}" r="1.8"/><circle cx="${x + 4}" cy="${y}" r="1.8"/><path d="M${x - 2.5} ${y + 5}q2.5 2.5 5 0"/></g>`;
Object.assign(PET_ART, {
  light: petSvg('<path class="soft" d="M15 31Q17 14 32 14t17 17Z"/><path d="M15 31Q17 14 32 14t17 17H15ZM32 14V8M21 49h22M27 31v18M37 31v18"/><path class="fine" d="M11 24l-4-2M53 24l4-2M32 5V3"/>' + spiritFace(32, 23)),
  leaf: petSvg('<path class="soft" d="M30 53C14 51 11 38 15 27c12 0 22 8 23 21M34 46c-2-18 7-29 22-30 1 15-7 27-22 30Z"/><path d="M30 53C14 51 11 38 15 27c12 0 22 8 23 21M34 46c-2-18 7-29 22-30 1 15-7 27-22 30ZM32 54V43M34 43l16-20M30 43l-12-9"/><path class="fine" d="M23 54h18"/>' + spiritFace(31, 39)),
  star: petSvg('<path class="soft" d="m32 8 7.2 15.1 16.7 2.3-12 11.8 2.9 16.6L32 46l-14.8 7.8 2.9-16.6-12-11.8 16.7-2.3Z"/><path d="m32 8 7.2 15.1 16.7 2.3-12 11.8 2.9 16.6L32 46l-14.8 7.8 2.9-16.6-12-11.8 16.7-2.3Z"/><path class="fine" d="M10 11v7M6.5 14.5h7M51 8v5M48.5 10.5h5"/>' + spiritFace(32, 29)),
  moon: petSvg('<path class="soft" d="M43 9a23 23 0 1 0 12 37A22 22 0 0 1 43 9Z"/><path d="M43 9a23 23 0 1 0 12 37A22 22 0 0 1 43 9Z"/><path class="fine" d="M13 15v7M9.5 18.5h7M50 16v5M47.5 18.5h5"/>' + spiritFace(27, 35)),
  tea: petSvg('<path class="soft" d="M14 28h32v16c0 8-6 13-16 13S14 52 14 44Z"/><path d="M14 28h32v16c0 8-6 13-16 13S14 52 14 44V28ZM46 32h5a7 7 0 0 1 0 14h-5M10 57h43"/><path class="fine" d="M23 23c-4-4 3-6 0-11M34 23c-4-4 3-6 0-11"/>' + spiritFace(30, 37)),
  fox: petSvg('<path class="soft" d="M12 24 18 8l14 10L46 8l6 16-4 25-16 9-16-9Z"/><path d="M12 24 18 8l14 10L46 8l6 16-4 25-16 9-16-9Z M24 46l8 5 8-5"/>'),
  whale: petSvg('<path class="soft" d="M9 34c7-13 19-18 32-13 8 3 12 10 12 18l-9-3c-4 12-14 18-26 14-6-2-9-8-9-16Z"/><path d="M9 34c7-13 19-18 32-13 8 3 12 10 12 18l-9-3c-4 12-14 18-26 14-6-2-9-8-9-16ZM42 21q3-10 7-10M47 22q8-7 12-4"/>'),
});
const bookArt = '<span class="sb-pet-book" aria-hidden="true"><span class="sb-pet-eye"></span><span class="sb-pet-eye"></span></span>';

function readPetStyle(): PetStyle {
  try {
    const raw = JSON.parse(localStorage.getItem(PET_STYLE_KEY) || "{}");
    if (raw.preset === "custom") return {
      preset: "custom",
      symbol: String(raw.symbol || "✦").slice(0, 2),
      color: /^#[0-9a-f]{6}$/i.test(raw.color) ? raw.color : "#93654b",
      background: /^#[0-9a-f]{6}$/i.test(raw.background) ? raw.background : "#f6efe6",
      art: PET_STYLES.some((style) => style.preset === raw.art) ? raw.art : (PET_STYLES.some((style) => style.preset === raw.baseArt) ? raw.baseArt : "book"),
      baseArt: PET_STYLES.some((style) => style.preset === raw.baseArt) ? raw.baseArt : (PET_STYLES.some((style) => style.preset === raw.art) ? raw.art : "book"),
      size: clamp(Number(raw.size), 75, 120, 100),
      aura: raw.aura === true,
      motion: ["still", "breathe", "float"].includes(raw.motion) ? raw.motion : "breathe"
    };
    return PET_STYLES.find((style) => style.preset === raw.preset) || PET_STYLES[0];
  } catch { return PET_STYLES[0]; }
}

export function applyPetStyle(pet: HTMLElement): void {
  const style = readPetStyle();
  const art = style.preset === "custom" ? style.art || "symbol" : style.preset;
  pet.dataset.petStyle = style.preset;
  pet.dataset.petArt = art;
  pet.dataset.petMotion = style.motion || "breathe";
  pet.classList.toggle("has-aura", style.aura === true);
  pet.style.setProperty("--sb-pet-color", style.color);
  pet.style.setProperty("--sb-pet-background", style.background);
  pet.style.setProperty("--sb-pet-scale", String((style.size || 100) / 100));
  const glyph = pet.querySelector<HTMLElement>(".sb-pet-glyph");
  if (glyph) {
    if (PET_ART[art]) setSafeHtml(glyph, PET_ART[art]);
    else glyph.textContent = style.symbol || "";
  }
  const dockArt = pet.querySelector<HTMLElement>(".sb-pet-dock-art");
  if (dockArt) {
    if (art === "book") setSafeHtml(dockArt, bookArt);
    else if (PET_ART[art]) setSafeHtml(dockArt, PET_ART[art]);
    else dockArt.textContent = style.symbol || "✦";
  }
}

export function mountPetDraggable(pet: HTMLElement, area: HTMLElement, ask?: PetAsk, getReading?: () => PetReadingContext | null, openShelf?: () => void, memory?: PetMemoryAdapter): void {
  applyPetStyle(pet);
  const docked = localStorage.getItem("sb-pet-visible") === "false";
  pet.classList.toggle("is-docked", docked);
  const dockButton = document.createElement("button");
  dockButton.type = "button";
  dockButton.className = "sb-pet-dock-button";
  setSafeHtml(dockButton, '<span class="sb-pet-dock-art" aria-hidden="true"></span>');
  dockButton.title = "唤出书灵";
  dockButton.setAttribute("aria-label", "唤出书灵，可上下拖动");
  let dockDragged = false;
  let dockStartY = 0;
  let dockStartTop = 0;
  dockButton.onpointerdown = (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    dockDragged = false;
    dockStartY = event.clientY;
    dockStartTop = pet.getBoundingClientRect().top;
    dockButton.setPointerCapture(event.pointerId);
    event.preventDefault();
  };
  dockButton.onpointermove = (event) => {
    if (!dockButton.hasPointerCapture(event.pointerId)) return;
    event.preventDefault();
    if (!dockDragged && Math.abs(event.clientY - dockStartY) < 4) return;
    dockDragged = true;
    const top = Math.max(8, Math.min(window.innerHeight - 54, dockStartTop + event.clientY - dockStartY));
    pet.style.setProperty("--sb-pet-dock-y", `${top}px`);
  };
  dockButton.onpointerup = (event) => {
    if (!dockButton.hasPointerCapture(event.pointerId)) return;
    dockButton.releasePointerCapture(event.pointerId);
    if (dockDragged) localStorage.setItem("sb-pet-dock-y-v1", pet.style.getPropertyValue("--sb-pet-dock-y"));
  };
  dockButton.onclick = () => {
    if (dockDragged) { dockDragged = false; return; }
    localStorage.setItem("sb-pet-visible", "true");
    pet.classList.remove("is-docked");
  };
  pet.appendChild(dockButton);
  setCssPropImportant(pet, "--sb-pet-dock-y", localStorage.getItem("sb-pet-dock-y-v1") || "42vh");
  applyPetStyle(pet);
  const minimizeButton = document.createElement("button");
  minimizeButton.type = "button";
  minimizeButton.className = "sb-pet-minimize";
  setSafeHtml(minimizeButton, '<span aria-hidden="true"></span>');
  minimizeButton.title = "将书灵收至屏幕边缘";
  minimizeButton.setAttribute("aria-label", "收起书灵");
  minimizeButton.onclick = (event) => {
    event.stopPropagation();
    localStorage.setItem("sb-pet-visible", "false");
    pet.classList.add("is-docked");
    area.querySelector(".sb-pet-cockpit")?.remove();
  };
  pet.appendChild(minimizeButton);
  let posX = 1;
  let posY = 0.28;
  try {
    const saved = JSON.parse(localStorage.getItem("sb-pet-position-v2") || "null");
    if (saved && typeof saved.x === "number" && typeof saved.y === "number") {
      posX = clamp(saved.x, 0, 1, posX);
      posY = clamp(saved.y, 0, 1, posY);
    }
  } catch (e) {
    // 默认位置
  }

  const setPetPosition = (): void => {
    const fromRight = 1 - posX;
    pet.style.setProperty("--sb-pet-right", `calc(${fromRight * 100}% - ${fromRight * 52}px)`);
    pet.style.setProperty("--sb-pet-y", `calc(${posY * 100}% - ${posY * 52}px)`);
  };
  setPetPosition();

  let isPetDragging = false;
  let activePointerId = -1;
  let containerRectCached: DOMRect | null = null;
  let targetRight = 0;
  let targetTop = 0;
  let startRight = 0;
  let startTop = 0;
  let startPointerX = 0;
  let startPointerY = 0;
  let hasMoved = false;
  let petRafId = 0;

  pet.onpointerdown = function(event: PointerEvent) {
    if ((event.target as HTMLElement).closest(".sb-pet-minimize,.sb-pet-dock-button")) return;
    if (pet.classList.contains("is-docked")) return;
    if (event.button !== 0 && event.pointerType === "mouse") return;
    activePointerId = event.pointerId;
    pet.setPointerCapture(activePointerId);
    isPetDragging = true;
    hasMoved = false;

    startPointerX = event.clientX;
    startPointerY = event.clientY;

    containerRectCached = new DOMRect(0, 0, area.clientWidth || window.innerWidth, area.clientHeight || window.innerHeight);

    startRight = parseFloat(getComputedStyle(pet).right) || 0;
    startTop = parseFloat(getComputedStyle(pet).top) || 0;
    targetRight = startRight;
    targetTop = startTop;

    event.preventDefault();
    event.stopPropagation();
  };

  pet.onpointermove = function(event: PointerEvent) {
    if (!isPetDragging || event.pointerId !== activePointerId || !containerRectCached) return;
    event.preventDefault();
    event.stopPropagation();

    const dist = Math.hypot(event.clientX - startPointerX, event.clientY - startPointerY);
    // 4px 拖拽死区判断：轻点/点击绝不触发位移与坐标刷新，杜绝向右下滑动问题！
    if (!hasMoved && dist < 4) return;

    if (!hasMoved) {
      hasMoved = true;
      pet.classList.add("is-dragging");
    }

    // 以当前坐标为起点跟随指针，避免首次拖动时跳位。
    const rawRight = startRight - (event.clientX - startPointerX);
    const rawTop = startTop + event.clientY - startPointerY;

    // 边界保护：确保不超出容器。
    const minX = 0;
    const maxX = Math.max(0, containerRectCached.width - 52);
    const minY = 8;
    const maxY = Math.max(8, containerRectCached.height - 52);

    targetRight = Math.max(minX, Math.min(maxX, rawRight));
    targetTop = Math.max(minY, Math.min(maxY, rawTop));

    if (!petRafId) petRafId = requestAnimationFrame(function() {
      petRafId = 0;
      pet.style.setProperty("--sb-pet-right", `${targetRight}px`);
      pet.style.setProperty("--sb-pet-y", `${targetTop}px`);
    });
  };

  const finishPetDrag = function(event: PointerEvent) {
    if (!isPetDragging || event.pointerId !== activePointerId) return;
    isPetDragging = false;
    pet.classList.remove("is-dragging");

    if (pet.hasPointerCapture(activePointerId)) {
      pet.releasePointerCapture(activePointerId);
    }
    activePointerId = -1;
    if (petRafId) { cancelAnimationFrame(petRafId); petRafId = 0; }

    // 如果未移动（是纯点击），绝对不修改任何坐标与位置变量，杜绝右下角滑动！
    if (!hasMoved) {
      containerRectCached = null;
      // 触发纯点击互动：原地灵动微弹并开启书灵伴读舱
      pet.classList.remove("sb-pet-clicked");
      void pet.offsetWidth;
      pet.classList.add("sb-pet-clicked");
      openPetCockpit(pet, area, ask, getReading, openShelf, memory);
      return;
    }

    // 是真实拖拽才写入新坐标并持久化
    if (containerRectCached && containerRectCached.width > 0 && containerRectCached.height > 0) {
      posX = clamp(1 - targetRight / Math.max(1, containerRectCached.width - 52), 0, 1, posX);
      posY = clamp(targetTop / Math.max(1, containerRectCached.height - 52), 0, 1, posY);
      setPetPosition();
      try {
        localStorage.setItem("sb-pet-position-v2", JSON.stringify({ x: posX, y: posY }));
      } catch (err) {
        // 忽略存储限制
      }
    }
    containerRectCached = null;
  };

  pet.onpointerup = finishPetDrag;
  pet.onpointercancel = finishPetDrag;
  pet.addEventListener("sb-pet-open", () => openPetCockpit(pet, area, ask, getReading, openShelf, memory));
  updatePetBadge(pet);
}

// =========================================================================
// 书灵伴读灵犀舱：心流番茄钟 (C) 与智囊传音向导 (D) 深度融合系统
// =========================================================================

export interface PomodoroState {
  active: boolean;
  paused: boolean;
  durationSeconds: number;
  remainingSeconds: number;
  timerId: number | null;
  strayThoughts: string[];
}

const pomodoroState: PomodoroState = {
  active: false,
  paused: false,
  durationSeconds: 25 * 60,
  remainingSeconds: 25 * 60,
  timerId: null,
  strayThoughts: []
};

function formatMinSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
}

function playZenChime(): void {
  try {
    const audioWin = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const AudioCtx = audioWin.AudioContext || audioWin.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(792, ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.65);
  } catch (e) {
    // 静音降级
  }
}

export function updatePetBadge(pet: HTMLElement): void {
  let badge = pet.querySelector(".sb-pet-timer-badge") as HTMLElement | null;
  if (!pomodoroState.active) {
    if (badge) badge.remove();
    pet.classList.remove("is-focusing");
    return;
  }
  pet.classList.add("is-focusing");
  if (!badge) {
    badge = document.createElement("div");
    badge.className = "sb-pet-timer-badge";
    pet.appendChild(badge);
  }
  const icon = pomodoroState.paused ? "⏸ " : "⏳ ";
  badge.textContent = icon + formatMinSec(pomodoroState.remainingSeconds);
}

export function openPetCockpit(pet: HTMLElement, area: HTMLElement, ask?: PetAsk, getReading?: () => PetReadingContext | null, openShelf?: () => void, memory?: PetMemoryAdapter): void {
  const existing = area.querySelector(".sb-pet-cockpit");
  if (existing) {
    existing.dispatchEvent(new Event("sb-pet-close"));
    return;
  }

  const el = function(tag: string, cls: string, text?: string): HTMLElement {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };

  const box = el("section", "sb-pet-cockpit");
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "书灵伴读");

  // 默认停在阅读区右侧；仍可从标题栏拖到用户喜欢的位置。
  const cockpitW = 410;
  const cockpitH = Math.min(620, Math.max(380, window.innerHeight - 32));
  const initTop = Math.min(80, Math.max(12, window.innerHeight - cockpitH - 12));

  setCssPropImportant(box, "left", "auto", "important");
  setCssPropImportant(box, "right", "8px", "important");
  box.style.setProperty("top", initTop + "px", "important");

  const closeCockpit = function(): void {
    box.remove();
    document.removeEventListener("keydown", onKeyDown);
    document.removeEventListener("pointerdown", onOutsidePointerDown, true);
  };

  const onOutsidePointerDown = function(evt: PointerEvent): void {
    const target = evt.target as Node | null;
    if (target && !box.contains(target) && !pet.contains(target)) closeCockpit();
  };
  box.addEventListener("sb-pet-close", () => closeCockpit());

  const onKeyDown = function(evt: KeyboardEvent): void {
    if (evt.key === "Escape") {
      closeCockpit();
    }
  };
  document.addEventListener("keydown", onKeyDown);

  // 1. 顶栏：拖拽手柄、双模态 Tab、关闭按钮
  const head = el("div", "sb-pet-cockpit-head");
  const dragHandle = el("div", "sb-pet-cockpit-drag");
  dragHandle.title = "按住此栏可自由拖动书灵伴读舱";

  const titleEl = el("span", "sb-pet-cockpit-title");
  titleEl.textContent = "书灵伴读";
  dragHandle.appendChild(titleEl);
  head.appendChild(dragHandle);

  const tabsWrap = el("div", "sb-pet-cockpit-tabs");
  let currentTab: "advisor" | "focus" | "style" = pomodoroState.active ? "focus" : "advisor";

  const tabAdvisor = el("button", "sb-pet-tab", "随读") as HTMLButtonElement;
  tabAdvisor.type = "button";

  const tabFocus = el("button", "sb-pet-tab", "专注一会") as HTMLButtonElement;
  tabFocus.type = "button";
  const focusDot = el("span", "sb-pet-tab-dot");
  tabFocus.appendChild(focusDot);

  tabsWrap.appendChild(tabAdvisor);
  tabsWrap.appendChild(tabFocus);
  const tabStyle = el("button", "sb-pet-tab", "装扮书灵") as HTMLButtonElement;
  tabStyle.type = "button";
  tabsWrap.appendChild(tabStyle);
  head.appendChild(tabsWrap);

  const closeBtn = el("button", "sb-pet-cockpit-close", "✕") as HTMLButtonElement;
  closeBtn.type = "button";
  closeBtn.title = "关闭书灵伴读舱";
  closeBtn.onclick = closeCockpit;
  head.appendChild(closeBtn);
  box.appendChild(head);

  // 主视区容器
  const body = el("div", "sb-pet-cockpit-body");
  box.appendChild(body);

  // 书灵只服务当前阅读，不承担首页探索或智囊团的跨人物讨论。
  const reading = getReading?.() || null;
  const advisorPane = el("div", "sb-pet-pane-advisor");
  if (!reading) {
    const lead = el("div", "sb-pet-lead");
    lead.appendChild(el("span", "sb-pet-eyebrow", "随读陪伴"));
    lead.appendChild(el("h3", "", "打开一本书，再和书灵聊"));
    lead.appendChild(el("p", "", "书灵陪你读当前章节；首页提问和智囊团各有自己的入口。"));
    advisorPane.appendChild(lead);
  }

  if (!reading) {
    const empty = el("div", "sb-pet-reading-empty");
    empty.appendChild(el("div", "sb-pet-reading-empty-title", "先选一本想读的书"));
    empty.appendChild(el("p", "", "打开书籍后，书灵会带上当前章节的内容，陪你理解、回想和尝试。"));
    const open = el("button", "sb-pet-ask-btn", "去书架选书") as HTMLButtonElement;
    open.type = "button";
    open.onclick = () => { closeCockpit(); openShelf?.(); };
    empty.appendChild(open);
    advisorPane.appendChild(empty);
  } else {
    const source = el("section", "sb-pet-reading-source");
    source.appendChild(el("span", "sb-pet-reading-source-label", reading.sourceLabel || "正在陪读"));
    source.appendChild(el("h4", "", reading.bookTitle));
    source.appendChild(el("div", "sb-pet-reading-chapter", reading.chapterTitle));
    if (reading.summary || reading.points.length || reading.originalExcerpt) {
      const details = document.createElement("details");
      details.className = "sb-pet-reading-details";
      const toggle = document.createElement("summary");
      toggle.textContent = "查看本章线索";
      details.appendChild(toggle);
      const sourcePreview = reading.originalExcerpt || reading.summary;
      if (sourcePreview) details.appendChild(el("p", "", sourcePreview.slice(0, 180) + (sourcePreview.length > 180 ? "…" : "")));
      if (reading.points.length) {
        const points = el("div", "sb-pet-reading-points");
        reading.points.slice(0, 3).forEach((point) => points.appendChild(el("span", "", point.split("：")[0])));
        details.appendChild(points);
      }
      source.appendChild(details);
    }
    advisorPane.appendChild(source);

    const askCard = el("div", "sb-pet-ask-card");
    const prompts = el("div", "sb-pet-reading-prompts");
    const askInput = document.createElement("textarea");
    askInput.className = "sb-pet-ask-input";
    askInput.placeholder = "关于这一章，你哪里没读懂，或想在生活里试一试？";
    askInput.rows = 2;
    let needsLifeContext = false;
    let selectedPromptLabel: string | null = null;
    const contextHint = el("p", "sb-pet-context-hint", "说一件你最近遇到的具体事，书灵才好把这一章和你联系起来。");
    const chapterName = reading.chapterTitle.replace(/^第\s*[0-9一二三四五六七八九十百]+\s*[章回节卷部]\s*/, "").slice(0, 18) || reading.chapterTitle;
    const firstPointName = reading.points[0]?.split("：")[0]?.trim();
    const originalOpening = reading.originalExcerpt?.replace(reading.chapterTitle, "").trim().split(/[。！？\n]/).find((line) => line.trim().length >= 8)?.replace(/\s+/g, "").slice(0, 20);
    const readingPrompts = [
      { label: `读懂「${chapterName}」`, question: `请结合当前章节的依据，解释「${chapterName}」具体在讲什么，哪些细节最重要？` },
      firstPointName
        ? { label: `「${firstPointName.slice(0, 12)}」怎么理解？`, question: `请结合当前章节，解释「${firstPointName}」的意思、依据和适用边界。` }
        : originalOpening
          ? { label: `原文里「${originalOpening}…」`, question: `原文开头「${originalOpening}」这一段该怎么理解？请只依据当前章节。` }
          : { label: "这章最值得留意什么？", question: `「${chapterName}」里最值得留意的观点或细节是什么？` },
      { label: "结合我的情况", question: "life" }
    ];
    readingPrompts.forEach(({ label, question }) => {
      const button = el("button", "sb-pet-ask-pill", label) as HTMLButtonElement;
      button.type = "button";
      button.onclick = () => {
        if (question === "life") {
          needsLifeContext = true;
          selectedPromptLabel = null;
          askCard.classList.add("needs-context");
          askInput.value = "";
          askInput.placeholder = "例如：我最近在工作中遇到……，最困扰我的是……";
          submitBtn.textContent = "结合我的情况";
          askInput.focus();
          return;
        }
        needsLifeContext = false;
        selectedPromptLabel = label;
        askCard.classList.remove("needs-context");
        askInput.value = question;
        void doAsk();
      };
      prompts.appendChild(button);
    });
    askCard.appendChild(prompts);
    askCard.appendChild(contextHint);
    askCard.appendChild(askInput);
    const askFoot = el("div", "sb-pet-ask-foot");
    const submitBtn = el("button", "sb-pet-ask-btn", "问书灵") as HTMLButtonElement;
    submitBtn.type = "button";
    askFoot.appendChild(submitBtn);
    askCard.appendChild(askFoot);
    advisorPane.appendChild(askCard);
    const replyArea = el("div", "sb-pet-reply-area");
    advisorPane.appendChild(replyArea);
    let askSerial = 0;
    const savedTurns = (memory?.load(reading.bookId) || []).filter((turn) => turn && typeof turn.question === "string" && typeof turn.mindset === "string").slice(-80);
    const previousCards: HTMLElement[] = [];
    const previousTurns: Array<{ question: string; answer: string }> = savedTurns.map((turn) => ({ question: turn.question, answer: [turn.diagnosis, turn.mindset, turn.action].join("\n") }));
    let currentCard: HTMLElement | null = null;
    const makeTurnCard = (turn: PetTurn, withActions = false): HTMLElement => {
      const fold = document.createElement("details");
      fold.className = "sb-pet-turn";
      fold.open = withActions;
      const title = document.createElement("summary");
      title.className = "sb-pet-turn-title";
      title.textContent = turn.question;
      fold.appendChild(title);
      const card = el("div", "sb-pet-reply-card");
      const header = el("div", "sb-pet-reply-head");
      header.appendChild(el("span", "sb-pet-reply-advisor", reading.bookTitle + " · " + turn.chapterTitle));
      header.appendChild(el("span", "sb-pet-reply-tag", turn.local ? "依据章节整理" : "结合当前章节"));
      card.appendChild(header);
      [["本章依据", turn.diagnosis], ["回答你的问题", turn.mindset], ["接下来可以试试", turn.action]].forEach(([heading, value]) => {
        const section = el("section", "sb-pet-answer-section");
        const copy = el("div", "sb-pet-answer-copy");
        copy.appendChild(el("h4", "", heading));
        copy.appendChild(el("p", "", value));
        section.appendChild(copy);
        card.appendChild(section);
      });
      fold.appendChild(card);
      return fold;
    };
    savedTurns.slice().reverse().forEach((turn) => previousCards.push(makeTurnCard(turn)));
    const historyView = (): HTMLElement => {
      const details = document.createElement("details");
      details.className = "sb-pet-answer-history";
      const summary = document.createElement("summary");
      summary.textContent = previousCards.length === 1 ? "查看上一个回答" : `查看之前的 ${previousCards.length} 个回答`;
      details.appendChild(summary);
      const list = el("div", "sb-pet-history-list");
      previousCards.forEach((card) => list.appendChild(card));
      details.appendChild(list);
      return details;
    };
    const archiveCurrent = (): void => {
      if (!currentCard) return;
      const archived = currentCard.cloneNode(true) as HTMLElement;
      (archived as HTMLDetailsElement).open = false;
      archived.querySelector(".sb-pet-reply-actions")?.remove();
      previousCards.unshift(archived);
      currentCard = null;
    };
    const renderReplyCard = (question: string, response: { diagnosis: string; mindset: string; action: string }, local: boolean): void => {
      archiveCurrent();
      replyArea.replaceChildren();
      const turn: PetTurn = { question, chapterTitle: reading.chapterTitle, diagnosis: response.diagnosis, mindset: response.mindset, action: response.action, local, timestamp: Date.now() };
      const card = makeTurnCard(turn, true);
      const sections: Array<[string, string]> = [["本章依据", response.diagnosis], ["回答你的问题", response.mindset], ["接下来可以试试", response.action]];
      const actions = el("div", "sb-pet-reply-actions");
      const copyButton = el("button", "sb-pet-action-btn", "复制回答") as HTMLButtonElement;
      copyButton.type = "button";
      copyButton.title = "复制问题与回答，可粘贴到笔记中";
      copyButton.onclick = () => {
        void navigator.clipboard.writeText(reading.bookTitle + " · " + reading.chapterTitle + "\n问题：" + question + "\n" + sections.map(([title, value]) => title + "：" + value).join("\n"));
        copyButton.textContent = "已复制";
      };
      actions.appendChild(copyButton);
      const againButton = el("button", "sb-pet-action-btn", "继续提问") as HTMLButtonElement;
      againButton.type = "button";
      againButton.onclick = () => {
        archiveCurrent();
        replyArea.replaceChildren(historyView());
        advisorPane.classList.remove("has-reply");
        askCard.classList.remove("needs-context");
        needsLifeContext = false;
        selectedPromptLabel = null;
        askInput.value = "";
        askInput.placeholder = "关于这一章，你哪里没读懂，或想在生活里试一试？";
        submitBtn.textContent = "问书灵";
        body.scrollTop = 0;
        askInput.focus();
      };
      actions.appendChild(againButton);
      card.querySelector(".sb-pet-reply-card")?.appendChild(actions);
      replyArea.appendChild(card);
      currentCard = card;
      previousTurns.push({ question, answer: sections.map(([title, value]) => `${title}：${value}`).join("\n") });
      memory?.save(reading, turn);
      if (previousCards.length) replyArea.appendChild(historyView());
      advisorPane.classList.add("has-reply");
      body.scrollTop = 0;
    };
    if (previousCards.length) replyArea.appendChild(historyView());
    const doAsk = async (): Promise<void> => {
      const userText = askInput.value.trim();
      if (!userText) { askInput.focus(); return; }
      const displayQuestion = selectedPromptLabel || userText;
      selectedPromptLabel = null;
      if (!needsLifeContext && /^这和我的生活有什么关系[？?]?$/.test(userText)) {
        needsLifeContext = true;
        askCard.classList.add("needs-context");
        askInput.value = "";
        askInput.placeholder = "说一件你最近遇到的事，以及你想弄明白什么";
        submitBtn.textContent = "结合我的情况";
        askInput.focus();
        return;
      }
      const question = needsLifeContext ? "我的实际情况：" + userText + "。请指出本章哪些观点真正适用，哪些不能仅凭现有信息判断。" : userText;
      const serial = ++askSerial;
      submitBtn.disabled = true;
      submitBtn.textContent = "正在结合这一章…";
      let response: { diagnosis: string; mindset: string; action: string } | null = null;
      if (ask) {
        const source = reading.originalExcerpt
          ? { bookTitle: reading.bookTitle, chapterTitle: reading.chapterTitle, originalExcerpt: reading.originalExcerpt }
          : { bookTitle: reading.bookTitle, chapterTitle: reading.chapterTitle, summary: reading.summary, points: reading.points };
        const recentTurns = previousTurns.slice(-2);
        const system = "你是智库的随读书灵，只帮助用户理解当前书籍章节。回答依据：" + JSON.stringify(source) + "。先前问答（仅供理解追问，不可当作原文）：" + JSON.stringify(recentTurns) + "。若提供的是原文片段，只能描述该片段，不能把其他章节的内容说成当前章；若片段不足以回答，应明确说明。不要编造原文、引语或页码。只输出 JSON 对象，字段 diagnosis、mindset、action。diagnosis 简述与本次提问有关的原文依据；mindset 直接回答本次问题。只有用户提供了个人情境，才引用其中的具体细节并说明适用边界；没有个人情境时，不要假装知道其经历，也不要强迫补充个人信息。action 给一个与本次问题相关的阅读或实践动作，不适合实践时可以建议核对原文。每项 1-2 句中文；不得把书中案例当作用户的生活。";
        try {
          const result = await ask(system, question, 900);
          if (result) {
            const json = JSON.parse(result.replace(/^```(?:json)?\s*|\s*```$/g, "").trim());
            if (["diagnosis", "mindset", "action"].every((key) => typeof json[key] === "string" && json[key].trim())) response = json;
          }
        } catch { /* 失败时退回明确标识的章节整理。 */ }
      }
      if (serial !== askSerial || !box.isConnected) return;
      const firstPoint = reading.points[0] || "";
      const fallback = {
        diagnosis: reading.originalExcerpt ? "我只能看到当前章节的原文片段。请针对片段中的一句话提问，我会依照原文解释。" : reading.summary || (firstPoint ? "这一章提到「" + firstPoint + "」。" : "这章尚无足够的整理内容，可先回到章节阅读。"),
        mindset: needsLifeContext ? "你提到「" + userText.slice(0, 35) + (userText.length > 35 ? "…" : "") + "」。可以用本章的「" + (firstPoint.split("：")[0] || reading.chapterTitle) + "」检查这件事；章节资料还不足以替你判断全部原因。" : "你问「" + userText.slice(0, 35) + (userText.length > 35 ? "…" : "") + "」。当前能核对的依据有限，请先查看本章线索或原文中的相关段落。",
        action: needsLifeContext ? "写下这件事中你能决定的一步，以及仍需要弄清的一点；再回到本章核对。" : "在本章标记一处与你的问题有关的原文，再追问那一处的意思。"
      };
      renderReplyCard(needsLifeContext ? userText : displayQuestion, response || fallback, !response);
      submitBtn.disabled = false;
      submitBtn.textContent = needsLifeContext ? "结合我的情况" : "问书灵";
    };
    submitBtn.onclick = () => { void doAsk(); };
    askInput.onkeydown = (event: KeyboardEvent) => {
      if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void doAsk(); }
    };
  }

  const stylePane = el("div", "sb-pet-style-pane");
  stylePane.appendChild(el("h3", "", "把书灵装扮成你喜欢的样子"));
  stylePane.appendChild(el("p", "sb-pet-style-hint", "选择造型或调整下方设置，书灵会立即变化并自动保存。"));
  const styleGrid = el("div", "sb-pet-style-grid");
  stylePane.appendChild(styleGrid);
  const customStyle = el("div", "sb-pet-custom-style");
  const customHeading = el("button", "sb-pet-custom-heading") as HTMLButtonElement;
  customHeading.type = "button";
  customHeading.setAttribute("aria-expanded", "false");
  customHeading.appendChild(el("span", "sb-pet-custom-title", "细调这位书灵"));
  const customHeadingPreview = el("span", "sb-pet-custom-heading-preview");
  customHeadingPreview.setAttribute("aria-hidden", "true");
  customHeading.appendChild(customHeadingPreview);
  const customHeadingHint = el("span", "sb-pet-custom-heading-hint", "展开细调");
  customHeading.appendChild(customHeadingHint);
  customStyle.appendChild(customHeading);
  const customBody = el("div", "sb-pet-custom-body");
  customBody.hidden = true;
  customHeading.onclick = () => {
    customBody.hidden = !customBody.hidden;
    customHeading.setAttribute("aria-expanded", String(!customBody.hidden));
    customHeadingHint.textContent = customBody.hidden ? "展开细调" : "收起细调";
  };
  const customPreview = el("div", "sb-pet-custom-preview");
  const customPreviewArt = el("span", "sb-pet-custom-preview-art");
  customPreview.appendChild(customPreviewArt);
  customPreview.appendChild(el("span", "", "当前效果"));
  customBody.appendChild(customPreview);
  const colorRow = el("div", "sb-pet-custom-colors");
  const colorInput = document.createElement("input");
  colorInput.type = "color";
  colorInput.setAttribute("aria-label", "书灵线条颜色");
  const foregroundLabel = el("label", "", "线条颜色");
  foregroundLabel.appendChild(colorInput);
  const backgroundInput = document.createElement("input");
  backgroundInput.type = "color";
  backgroundInput.setAttribute("aria-label", "书灵底色");
  const backgroundLabel = el("label", "", "底色");
  backgroundLabel.appendChild(backgroundInput);
  colorRow.appendChild(foregroundLabel);
  colorRow.appendChild(backgroundLabel);
  customBody.appendChild(colorRow);
  const sizeRow = el("label", "sb-pet-custom-size", "大小");
  const sizeValue = el("span", "sb-pet-size-value", "100%");
  const sizeInput = document.createElement("input");
  sizeInput.type = "range";
  sizeInput.min = "75";
  sizeInput.max = "120";
  sizeInput.step = "5";
  sizeInput.setAttribute("aria-label", "书灵图案大小");
  sizeRow.appendChild(sizeInput);
  sizeRow.appendChild(sizeValue);
  customBody.appendChild(sizeRow);
  customBody.appendChild(el("div", "sb-pet-custom-label", "动起来的方式"));
  const motionOptions = el("div", "sb-pet-custom-motion-options");
  const motionRow = el("div", "sb-pet-custom-motion");
  motionOptions.appendChild(motionRow);
  const auraButton = el("button", "sb-pet-custom-aura", "柔光光晕") as HTMLButtonElement;
  auraButton.type = "button";
  motionOptions.appendChild(auraButton);
  customBody.appendChild(motionOptions);
  customStyle.appendChild(customBody);
  stylePane.appendChild(customStyle);
  let artChoice = "book";
  let motionChoice: "still" | "breathe" | "float" = "breathe";
  let auraChoice = false;
  const updateCustomPreview = (): void => {
    customPreview.style.setProperty("--sb-pet-color", colorInput.value);
    customPreview.style.setProperty("--sb-pet-background", backgroundInput.value);
    customPreview.style.setProperty("--sb-pet-scale", String(Number(sizeInput.value) / 100));
    customPreview.dataset.petMotion = motionChoice;
    customPreview.classList.toggle("has-aura", auraChoice);
    if (artChoice === "book") setSafeHtml(customPreviewArt, bookArt);
    else if (PET_ART[artChoice]) setSafeHtml(customPreviewArt, PET_ART[artChoice]);
    else setSafeHtml(customPreviewArt, bookArt);
    setSafeHtml(customHeadingPreview, customPreviewArt.innerHTML);
    customHeadingPreview.style.color = colorInput.value;
    customHeadingPreview.style.backgroundColor = backgroundInput.value;
    sizeValue.textContent = sizeInput.value + "%";
    auraButton.classList.toggle("is-active", auraChoice);
    auraButton.setAttribute("aria-pressed", String(auraChoice));
    motionRow.querySelectorAll("button").forEach((button) => button.classList.toggle("is-active", (button as HTMLElement).dataset.motion === motionChoice));
  };
  const commitStyle = (): void => {
    localStorage.setItem(PET_STYLE_KEY, JSON.stringify({ preset: "custom", art: artChoice, baseArt: artChoice, symbol: "", color: colorInput.value, background: backgroundInput.value, size: Number(sizeInput.value), aura: auraChoice, motion: motionChoice }));
    applyPetStyle(pet);
    styleGrid.querySelectorAll("button").forEach((button) => button.classList.toggle("is-active", (button as HTMLElement).dataset.art === artChoice));
    updateCustomPreview();
  };
  (["still", "breathe", "float"] as const).forEach((motion) => {
    const button = el("button", "sb-pet-custom-motion-option", { still: "静止", breathe: "轻呼吸", float: "轻漂浮" }[motion]) as HTMLButtonElement;
    button.type = "button";
    button.dataset.motion = motion;
    button.onclick = () => { motionChoice = motion; commitStyle(); };
    motionRow.appendChild(button);
  });
  colorInput.oninput = commitStyle;
  backgroundInput.oninput = commitStyle;
  sizeInput.oninput = commitStyle;
  auraButton.onclick = () => { auraChoice = !auraChoice; commitStyle(); };
  const renderStyles = (): void => {
    const selected = readPetStyle();
    artChoice = selected.preset === "custom" ? selected.art || "book" : selected.preset;
    motionChoice = selected.motion || "breathe";
    auraChoice = selected.aura === true;
    colorInput.value = selected.color;
    backgroundInput.value = selected.background;
    sizeInput.value = String(selected.size || 100);
    styleGrid.replaceChildren();
    PET_STYLES.forEach((style) => {
      const button = el("button", "sb-pet-style-option") as HTMLButtonElement;
      button.type = "button";
      button.dataset.art = style.preset;
      button.classList.toggle("is-active", artChoice === style.preset);
      const preview = el("span", "sb-pet-style-preview");
      setSafeHtml(preview, style.preset === "book" ? bookArt : PET_ART[style.preset]);
      preview.style.color = style.color;
      preview.style.backgroundColor = style.background;
      preview.style.setProperty("--sb-pet-color", style.color);
      button.appendChild(preview);
      button.appendChild(el("span", "", style.name));
      button.onclick = () => {
        localStorage.setItem(PET_STYLE_KEY, JSON.stringify(style));
        applyPetStyle(pet);
        renderStyles();
      };
      styleGrid.appendChild(button);
    });
    updateCustomPreview();
  };
  renderStyles();

  const focusPane = el("div", "sb-pet-pane-focus");

  const dialCard = el("div", "sb-pet-dial-card");
  if (pomodoroState.active && !pomodoroState.paused) {
    dialCard.classList.add("is-active-focus");
  }
  const timeVal = el("div", "sb-pet-dial-time", formatMinSec(pomodoroState.remainingSeconds));
  const statusLbl = el("div", "sb-pet-dial-status", pomodoroState.active ? (pomodoroState.paused ? "专注已暂停" : "正在专注阅读") : "选一段时间，安心读一会儿");
  dialCard.appendChild(timeVal);
  dialCard.appendChild(statusLbl);

  const presetDurations: Array<[number, string]> = [
    [15, "15 分钟 · 短读"],
    [25, "25 分钟 · 日常"],
    [45, "45 分钟 · 深读"],
    [60, "60 分钟 · 长读"]
  ];

  const presetsRowFocus = el("div", "sb-pet-presets-row");
  const presetButtons: HTMLButtonElement[] = [];

  presetDurations.forEach(function([mins, pLabel]) {
    const pb = el("button", "sb-pet-preset-btn", pLabel) as HTMLButtonElement;
    pb.type = "button";
    if (pomodoroState.durationSeconds === mins * 60) pb.classList.add("is-active");
    pb.onclick = function() {
      if (pomodoroState.active) return;
      pomodoroState.durationSeconds = mins * 60;
      pomodoroState.remainingSeconds = mins * 60;
      presetButtons.forEach(function(b) { b.classList.remove("is-active"); });
      pb.classList.add("is-active");
      timeVal.textContent = formatMinSec(pomodoroState.remainingSeconds);
    };
    presetButtons.push(pb);
    presetsRowFocus.appendChild(pb);
  });
  dialCard.appendChild(presetsRowFocus);

  const ctrlRow = el("div", "sb-pet-ctrl-row");
  const primaryCtrl = el("button", "sb-pet-primary-ctrl", pomodoroState.active ? (pomodoroState.paused ? "继续专注" : "暂停专注") : "开始专注") as HTMLButtonElement;
  primaryCtrl.type = "button";

  const resetCtrl = el("button", "sb-pet-secondary-ctrl", "放弃本次") as HTMLButtonElement;
  resetCtrl.type = "button";
  applyCssProps(resetCtrl, { "display": pomodoroState.active ? "inline-block" : "none" });

  ctrlRow.appendChild(primaryCtrl);
  ctrlRow.appendChild(resetCtrl);
  dialCard.appendChild(ctrlRow);
  focusPane.appendChild(dialCard);

  // 闪念暂存区
  const straySec = el("div", "sb-pet-stray-sec");
  const strayLbl = el("div", "sb-pet-stray-lbl", "暂存脑中的杂念");
  const strayInputRow = el("div", "sb-pet-stray-input-row");
  const strayInput = document.createElement("input");
  strayInput.className = "sb-pet-stray-input";
  strayInput.placeholder = "想到杂事或灵感？回车暂存...";
  const strayAddBtn = el("button", "sb-pet-stray-btn", "暂存") as HTMLButtonElement;
  strayAddBtn.type = "button";
  strayInputRow.appendChild(strayInput);
  strayInputRow.appendChild(strayAddBtn);

  const strayList = el("div", "sb-pet-stray-list");
  straySec.appendChild(strayLbl);
  straySec.appendChild(strayInputRow);
  straySec.appendChild(strayList);
  focusPane.appendChild(straySec);

  const renderStrays = function(): void {
    strayList.replaceChildren();
    pomodoroState.strayThoughts.forEach(function(th, idx) {
      const item = el("div", "sb-pet-stray-item");
      const txt = el("span", "", (idx + 1) + ". " + th);
      const del = el("button", "sb-pet-action-btn", "✕") as HTMLButtonElement;
      del.type = "button";
      applyCssProps(del, { "padding": "1px 5px" });
      del.onclick = function() {
        pomodoroState.strayThoughts.splice(idx, 1);
        renderStrays();
      };
      item.appendChild(txt);
      item.appendChild(del);
      strayList.appendChild(item);
    });
  };

  const addStray = function(): void {
    const val = strayInput.value.trim();
    if (!val) return;
    pomodoroState.strayThoughts.push(val);
    strayInput.value = "";
    renderStrays();
  };
  strayAddBtn.onclick = addStray;
  strayInput.onkeydown = function(e: KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      addStray();
    }
  };

  // 伴读心流纪要与今日成就卡片（填补空白，提升丰满度）
  const achieveCard = el("div", "sb-pet-achieve-card");
  const achieveHead = el("div", "sb-pet-achieve-head");
  setSafeHtml(achieveHead, "<span>📈 今日心流纪要 · 伴读成就</span><span style=\"font-size:10.5px;color:var(--sb-muted)\">深度沉浸</span>");
  achieveCard.appendChild(achieveHead);

  const achieveGrid = el("div", "sb-pet-achieve-grid");

  const itemTodayM = el("div", "sb-pet-achieve-item");
  const numTodayM = el("div", "sb-pet-achieve-num", "0");
  const lblTodayM = el("div", "sb-pet-achieve-lbl", "今日专注(分)");
  itemTodayM.appendChild(numTodayM);
  itemTodayM.appendChild(lblTodayM);

  const itemTodayS = el("div", "sb-pet-achieve-item");
  const numTodayS = el("div", "sb-pet-achieve-num", "0");
  const lblTodayS = el("div", "sb-pet-achieve-lbl", "完成轮次");
  itemTodayS.appendChild(numTodayS);
  itemTodayS.appendChild(lblTodayS);

  const itemTotalM = el("div", "sb-pet-achieve-item");
  const numTotalM = el("div", "sb-pet-achieve-num", "0");
  const lblTotalM = el("div", "sb-pet-achieve-lbl", "累计心流(分)");
  itemTotalM.appendChild(numTotalM);
  itemTotalM.appendChild(lblTotalM);

  achieveGrid.appendChild(itemTodayM);
  achieveGrid.appendChild(itemTodayS);
  achieveGrid.appendChild(itemTotalM);
  achieveCard.appendChild(achieveGrid);

  const barWrap = el("div", "sb-pet-achieve-bar-wrap");
  const barHead = el("div", "sb-pet-achieve-bar-head");
  const barLbl = el("span", "", "今日心流目标 (50分钟)");
  const barPct = el("span", "", "0%");
  barHead.appendChild(barLbl);
  barHead.appendChild(barPct);
  barWrap.appendChild(barHead);

  const barTrack = el("div", "sb-pet-achieve-track");
  const barFill = el("div", "sb-pet-achieve-fill");
  applyCssProps(barFill, { "width": "0%" });
  barTrack.appendChild(barFill);
  barWrap.appendChild(barTrack);
  achieveCard.appendChild(barWrap);

  const zenMotto = el("div", "sb-pet-zen-motto", "“流水不争先，争的是滔滔不绝。保持节奏，心流自成。”");
  achieveCard.appendChild(zenMotto);
  focusPane.appendChild(achieveCard);

  const updateStatsText = function(): void {
    let raw: { totalMinutes?: number; todayMinutes?: number; totalSessions?: number; todaySessions?: number; lastDate?: string } = {};
    try {
      raw = JSON.parse(localStorage.getItem("sb-focus-stats-v1") || "{}");
    } catch (e) {
      raw = {};
    }
    const todayM = raw.todayMinutes || 0;
    const todayS = raw.todaySessions || 0;
    const totalM = raw.totalMinutes || todayM;

    numTodayM.textContent = String(todayM);
    numTodayS.textContent = String(todayS);
    numTotalM.textContent = String(totalM);

    const targetMinutes = 50;
    const pct = Math.min(100, Math.round((todayM / targetMinutes) * 100));
    barPct.textContent = pct + "%";
    barFill.style.width = pct + "%";
  };
  updateStatsText();

  // -------------------------------------------------------------
  // 番茄钟核心驱动与视图刷新
  // -------------------------------------------------------------
  const onPomodoroTick = function(): void {
    timeVal.textContent = formatMinSec(pomodoroState.remainingSeconds);
    applyCssProps(focusDot, { "display": pomodoroState.active ? "inline-block" : "none" });
    updatePetBadge(pet);
  };

  const startPomodoro = function(): void {
    pomodoroState.active = true;
    pomodoroState.paused = false;
    primaryCtrl.textContent = "暂停专注";
    applyCssProps(resetCtrl, { "display": "inline-block" });
    statusLbl.textContent = "正在专注阅读";
    applyCssProps(focusDot, { "display": "inline-block" });
    dialCard.classList.add("is-active-focus");
    updatePetBadge(pet);

    if (pomodoroState.timerId) clearInterval(pomodoroState.timerId);
    pomodoroState.timerId = window.setInterval(function() {
      if (pomodoroState.paused) return;
      if (pomodoroState.remainingSeconds > 0) {
        pomodoroState.remainingSeconds--;
        onPomodoroTick();
      } else {
        // 完成专注
        clearInterval(pomodoroState.timerId as number);
        pomodoroState.timerId = null;
        pomodoroState.active = false;
        pomodoroState.paused = false;
        pomodoroState.remainingSeconds = pomodoroState.durationSeconds;
        dialCard.classList.remove("is-active-focus");
        playZenChime();
        updatePetBadge(pet);

        // 累计持久化统计
        let raw: { totalMinutes?: number; todayMinutes?: number; totalSessions?: number; todaySessions?: number; lastDate?: string } = {};
        try {
          raw = JSON.parse(localStorage.getItem("sb-focus-stats-v1") || "{}");
        } catch (e) {
          raw = {};
        }
        const todayStr = new Date().toISOString().slice(0, 10);
        if (raw.lastDate !== todayStr) {
          raw.todayMinutes = 0;
          raw.todaySessions = 0;
          raw.lastDate = todayStr;
        }
        const sessionM = Math.round(pomodoroState.durationSeconds / 60);
        raw.totalMinutes = (raw.totalMinutes || 0) + sessionM;
        raw.todayMinutes = (raw.todayMinutes || 0) + sessionM;
        raw.totalSessions = (raw.totalSessions || 0) + 1;
        raw.todaySessions = (raw.todaySessions || 0) + 1;
        try {
          localStorage.setItem("sb-focus-stats-v1", JSON.stringify(raw));
        } catch (e) {}

        updateStatsText();
        primaryCtrl.textContent = "开始专注";
        applyCssProps(resetCtrl, { "display": "none" });
        statusLbl.textContent = "完成了一段专注阅读";
      }
    }, 1000);
  };

  primaryCtrl.onclick = function() {
    if (!pomodoroState.active) {
      startPomodoro();
    } else if (pomodoroState.paused) {
      pomodoroState.paused = false;
      primaryCtrl.textContent = "暂停专注";
      statusLbl.textContent = "正在专注阅读";
      dialCard.classList.add("is-active-focus");
      updatePetBadge(pet);
    } else {
      pomodoroState.paused = true;
      primaryCtrl.textContent = "继续专注";
      statusLbl.textContent = "专注已暂停";
      dialCard.classList.remove("is-active-focus");
      updatePetBadge(pet);
    }
  };

  resetCtrl.onclick = function() {
    if (pomodoroState.timerId) clearInterval(pomodoroState.timerId);
    pomodoroState.timerId = null;
    pomodoroState.active = false;
    pomodoroState.paused = false;
    pomodoroState.remainingSeconds = pomodoroState.durationSeconds;
    applyCssProps(focusDot, { "display": "none" });
    dialCard.classList.remove("is-active-focus");
    primaryCtrl.textContent = "开始专注";
    applyCssProps(resetCtrl, { "display": "none" });
    statusLbl.textContent = "专注已重置";
    timeVal.textContent = formatMinSec(pomodoroState.remainingSeconds);
    updatePetBadge(pet);
  };

  // -------------------------------------------------------------
  // Tab 切换逻辑
  // -------------------------------------------------------------
  const switchTab = function(t: "advisor" | "focus" | "style"): void {
    currentTab = t;
    tabAdvisor.classList.toggle("is-active", currentTab === "advisor");
    tabFocus.classList.toggle("is-active", currentTab === "focus");
    tabStyle.classList.toggle("is-active", currentTab === "style");
    body.replaceChildren();
    if (currentTab === "advisor") {
      body.appendChild(advisorPane);
    } else if (currentTab === "focus") {
      body.appendChild(focusPane);
      renderStrays();
      updateStatsText();
      onPomodoroTick();
    } else {
      body.appendChild(stylePane);
      renderStyles();
    }
  };

  tabAdvisor.onclick = function() { switchTab("advisor"); };
  tabFocus.onclick = function() { switchTab("focus"); };
  tabStyle.onclick = function() { switchTab("style"); };

  // 初始化视图
  switchTab(currentTab);
  renderStrays();
  updatePetBadge(pet);
  area.appendChild(box);
  document.addEventListener("pointerdown", onOutsidePointerDown, true);

  // -------------------------------------------------------------
  // 面板自由拖拽
  // -------------------------------------------------------------
  let isBoxDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let boxOrigRight = 0;
  let boxOrigTop = 0;
  let cachedMaxLeft = 0;
  let cachedMaxTop = 0;
  let rafId = 0;

  dragHandle.onpointerdown = function(event: PointerEvent) {
    const targetEl = event.target as HTMLElement | null;
    if (targetEl && targetEl.closest("button")) return;
    if (event.button !== 0 && event.pointerType === "mouse") return;

    dragHandle.setPointerCapture(event.pointerId);
    isBoxDragging = true;
    dragHandle.classList.add("is-dragging");
    box.classList.add("is-dragging");

    const bRect = box.getBoundingClientRect();

    dragStartX = event.clientX;
    dragStartY = event.clientY;
    boxOrigRight = parseFloat(getComputedStyle(box).right) || 8;
    boxOrigTop = parseFloat(getComputedStyle(box).top) || 10;
    cachedMaxLeft = Math.max(10, (area.clientWidth || window.innerWidth) - bRect.width - 10);
    cachedMaxTop = Math.max(10, (area.clientHeight || window.innerHeight) - bRect.height - 10);

    setCssPropImportant(box, "left", "auto", "important");
    box.style.setProperty("top", boxOrigTop + "px", "important");
    box.style.setProperty("right", boxOrigRight + "px", "important");
    setCssPropImportant(box, "bottom", "auto", "important");
    setCssPropImportant(box, "transform", "none", "important");
    event.preventDefault();
  };

  dragHandle.onpointermove = function(event: PointerEvent) {
    if (!isBoxDragging) return;
    event.preventDefault();
    event.stopPropagation();
    const deltaX = event.clientX - dragStartX;
    const deltaY = event.clientY - dragStartY;

    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(function() {
      const targetRight = Math.max(8, Math.min(cachedMaxLeft, boxOrigRight - deltaX));
      const targetTop = Math.max(10, Math.min(cachedMaxTop, boxOrigTop + deltaY));
      box.style.setProperty("right", targetRight + "px", "important");
      box.style.setProperty("top", targetTop + "px", "important");
    });
  };

  const finishBoxDrag = function(event: PointerEvent) {
    if (!isBoxDragging) return;
    isBoxDragging = false;
    dragHandle.classList.remove("is-dragging");
    box.classList.remove("is-dragging");
    if (dragHandle.hasPointerCapture(event.pointerId)) {
      dragHandle.releasePointerCapture(event.pointerId);
    }
    if (rafId) cancelAnimationFrame(rafId);
  };

  dragHandle.onpointerup = finishBoxDrag;
  dragHandle.onpointercancel = finishBoxDrag;
}

