// 单书认知星图与网页端共用绘制模块；学习入口仍由原视图负责。
import type { Book } from "./types";
import { renderGraphExplore } from "../../cognitive-map.js";
import { renderVisualBookV3 } from "../../visual-book-v3.js";

export function renderRadialGraph(
  root: HTMLElement,
  book: Book,
  onOpenPoint: (ci: number, pi: number) => void,
  options?: {
    readingProgress?: { ci: number; pos: number };
    allBooks?: Book[];
    onOpenBook?: (id: string) => void;
    onOpenBookPoint?: (id: string, ci: number, pi: number) => void;
    onOpenRead?: (ci: number) => void;
    onOpenChat?: () => void;
    onOpenMethods?: () => void;
    onOpenSource?: (ci: number, quote: string) => void;
    initialState?: { activeViewId?: string; activeCi?: number; selectedEntity?: any; v3Mode?: string; v3Question?: string; v3Expanded?: string[] };
    onStateChange?: (state: { activeViewId?: string; activeCi?: number; selectedEntity?: any; v3Mode?: string; v3Question?: string; v3Expanded?: string[] }) => void;
    onGoBack?: () => void;
    aiReady?: () => boolean;
    callAI?: (system: string, prompt: string, tokens: number) => Promise<string | null>;
  }
): void {
  renderVisualBookV3(root, book, onOpenPoint, { ...options, renderLegacy: renderGraphExplore });
}
