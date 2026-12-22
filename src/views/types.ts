/**
 * 日月同辉 (SunMoonGlow) - 视图层共享上下文与类型定义
 */

export interface ViewContext {
  st: any;
  save: () => void;
  draw: () => void;
  drawKeep: (selector?: string) => void;
  toast: (msg: string) => void;
  uid: (prefix: string) => string;
  esc: (str: any) => string;
  day: (offset?: number) => string;
  fmt: (date: any) => string;
  fmtMMDD: (date: any) => string;
  getNoteCategory: (n: any) => '创作' | '灵感';
  layouts?: any[];
}
