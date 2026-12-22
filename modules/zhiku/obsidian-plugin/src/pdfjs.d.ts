// pdfjs-dist legacy 构建的类型声明（仅用到 getDocument / GlobalWorkerOptions）
declare module "pdfjs-dist/legacy/build/pdf.js" {
  export interface PdfViewport {
    width: number;
    height: number;
  }
  export interface PdfPage {
    view: number[];
    getTextContent(): Promise<{ items: Array<{ str?: string }> }>;
    getViewport(options: { scale: number }): PdfViewport;
    render(options: { canvasContext: CanvasRenderingContext2D; viewport: PdfViewport }): { promise: Promise<void> };
  }
  export interface PdfDoc {
    numPages: number;
    getPage(n: number): Promise<PdfPage>;
  }
  export const GlobalWorkerOptions: { workerSrc: string };
  export function getDocument(src: { data: ArrayBuffer }): { promise: Promise<PdfDoc> };
}
