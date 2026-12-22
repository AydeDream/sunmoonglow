/* Shared avatar cropper for the web app and Obsidian plugin. */
(function (host) {
  "use strict";
  const SIZE = 600;
  const OUTPUT = 320;
  const MAX_ZOOM = 6;
  const STYLE_ID = "zhiku-avatar-cropper-style";

  function styles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .sb-avatar-cropper-overlay{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(31,27,23,.62)}
      .sb-avatar-cropper-dialog{box-sizing:border-box;width:min(100%,460px);max-height:calc(100vh - 40px);overflow:auto;padding:24px;background:#fffdf9;color:#302b26;border:1px solid #e2d6c8;border-radius:18px;box-shadow:0 20px 60px rgba(0,0,0,.24);font-family:system-ui,-apple-system,sans-serif}
      .sb-avatar-cropper-dialog h2{margin:0 0 8px;font-size:21px;line-height:1.4;color:inherit}
      .sb-avatar-cropper-dialog p{margin:0 0 18px;color:#756d64;font-size:13px;line-height:1.6}
      .sb-avatar-cropper-frame{position:relative;box-sizing:border-box;width:min(100%,380px);aspect-ratio:1;margin:0 auto 20px;overflow:hidden;border:2px solid #ad8267;border-radius:12px;background:#ded8d0;box-shadow:0 0 0 4px #f3e9de}
      .sb-avatar-cropper-canvas{display:block;width:100%;height:100%;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
      .sb-avatar-cropper-canvas:active{cursor:grabbing}
      .sb-avatar-cropper-actions{display:flex;justify-content:flex-end;gap:10px}
      .sb-avatar-cropper-actions button{box-sizing:border-box;min-height:42px;padding:9px 16px;border:1px solid #dacdc0;border-radius:9px;background:#fffdf9;color:#302b26;font:inherit;cursor:pointer}
      .sb-avatar-cropper-actions button:hover{background:#f4ebe2}
      .sb-avatar-cropper-actions .sb-avatar-cropper-use{border-color:#8b6048;background:#8b6048;color:white}
      .sb-avatar-cropper-actions .sb-avatar-cropper-use:hover{background:#744b36;color:white}
      .sb-avatar-cropper-actions button:focus-visible,.sb-avatar-cropper-canvas:focus-visible{outline:3px solid #c47a5a;outline-offset:2px}
    `;
    document.head.appendChild(style);
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("图片无法读取"));
      image.src = url;
    });
  }

  async function open(file) {
    if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("请选择 JPG、PNG 或 WebP 图片");
    if (file.size > 5_000_000) throw new Error("原图不能超过 5 MB");
    const url = URL.createObjectURL(file);
    let image;
    try { image = await loadImage(url); }
    catch (error) { URL.revokeObjectURL(url); throw error; }
    if (!image.width || !image.height || image.width * image.height > 30_000_000) {
      URL.revokeObjectURL(url);
      throw new Error("图片尺寸过大，请换一张图片");
    }
    styles();
    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.className = "sb-avatar-cropper-overlay";
      const dialog = document.createElement("div");
      dialog.className = "sb-avatar-cropper-dialog";
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
      dialog.setAttribute("aria-label", "裁剪人物头像");
      const heading = document.createElement("h2");
      heading.textContent = "裁剪头像";
      const help = document.createElement("p");
      help.textContent = "拖动照片调整位置，滚轮或双指缩放。方框内将保存为头像。";
      const frame = document.createElement("div");
      frame.className = "sb-avatar-cropper-frame";
      const canvas = document.createElement("canvas");
      canvas.className = "sb-avatar-cropper-canvas";
      canvas.width = canvas.height = SIZE;
      canvas.tabIndex = 0;
      frame.appendChild(canvas);
      const actions = document.createElement("div");
      actions.className = "sb-avatar-cropper-actions";
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.textContent = "取消";
      const use = document.createElement("button");
      use.type = "button";
      use.className = "sb-avatar-cropper-use";
      use.textContent = "使用此头像";
      actions.append(cancel, use);
      dialog.append(heading, help, frame, actions);
      overlay.appendChild(dialog);
      document.body.appendChild(overlay);
      const context = canvas.getContext("2d");
      const base = Math.max(SIZE / image.width, SIZE / image.height);
      const points = new Map();
      // Leave a little crop margin on every side, including the short side of portrait photos.
      let zoom = 1.25;
      let panX = 0;
      let panY = 0;
      let closed = false;
      const dimensions = () => [image.width * base * zoom, image.height * base * zoom];
      const clamp = () => {
        const [width, height] = dimensions();
        panX = Math.max((SIZE - width) / 2, Math.min((width - SIZE) / 2, panX));
        panY = Math.max((SIZE - height) / 2, Math.min((height - SIZE) / 2, panY));
      };
      const paint = (target, size) => {
        const [width, height] = dimensions();
        target.clearRect(0, 0, size, size);
        target.save();
        target.scale(size / SIZE, size / SIZE);
        target.drawImage(image, (SIZE - width) / 2 + panX, (SIZE - height) / 2 + panY, width, height);
        target.restore();
      };
      const draw = () => paint(context, SIZE);
      const position = (event) => {
        const rect = canvas.getBoundingClientRect();
        return { x: (event.clientX - rect.left) * SIZE / rect.width, y: (event.clientY - rect.top) * SIZE / rect.height };
      };
      const zoomAt = (next, point) => {
        next = Math.max(1, Math.min(MAX_ZOOM, next));
        const ratio = next / zoom;
        panX = point.x - SIZE / 2 - (point.x - SIZE / 2 - panX) * ratio;
        panY = point.y - SIZE / 2 - (point.y - SIZE / 2 - panY) * ratio;
        zoom = next;
        clamp();
      };
      const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
      const pointerDown = (event) => {
        event.preventDefault();
        points.set(event.pointerId, position(event));
        try { canvas.setPointerCapture(event.pointerId); } catch (_) { /* Synthetic events may not have capture. */ }
      };
      const pointerMove = (event) => {
        if (!points.has(event.pointerId)) return;
        event.preventDefault();
        const before = [...points.values()];
        const previous = points.get(event.pointerId);
        const current = position(event);
        points.set(event.pointerId, current);
        const after = [...points.values()];
        if (after.length >= 2) {
          const oldMiddle = midpoint(before[0], before[1]);
          const newMiddle = midpoint(after[0], after[1]);
          const oldDistance = distance(before[0], before[1]);
          if (oldDistance > 0) zoomAt(zoom * distance(after[0], after[1]) / oldDistance, oldMiddle);
          panX += newMiddle.x - oldMiddle.x;
          panY += newMiddle.y - oldMiddle.y;
        } else {
          panX += current.x - previous.x;
          panY += current.y - previous.y;
        }
        clamp();
        draw();
      };
      const pointerUp = (event) => { points.delete(event.pointerId); };
      const wheel = (event) => {
        event.preventDefault();
        zoomAt(zoom * Math.exp(-event.deltaY * 0.0015), position(event));
        draw();
      };
      const key = (event) => { if (event.key === "Escape") finish(null); };
      function finish(value) {
        if (closed) return;
        closed = true;
        document.removeEventListener("keydown", key);
        URL.revokeObjectURL(url);
        overlay.remove();
        resolve(value);
      }
      canvas.addEventListener("pointerdown", pointerDown);
      canvas.addEventListener("pointermove", pointerMove);
      canvas.addEventListener("pointerup", pointerUp);
      canvas.addEventListener("pointercancel", pointerUp);
      canvas.addEventListener("wheel", wheel, { passive: false });
      document.addEventListener("keydown", key);
      overlay.addEventListener("click", (event) => { if (event.target === overlay) finish(null); });
      cancel.onclick = () => finish(null);
      use.onclick = () => {
        const output = document.createElement("canvas");
        output.width = output.height = OUTPUT;
        const outputContext = output.getContext("2d");
        if (!outputContext) { finish(null); return; }
        paint(outputContext, OUTPUT);
        let data = output.toDataURL("image/webp", 0.82);
        if (!data.startsWith("data:image/webp;")) data = output.toDataURL("image/jpeg", 0.82);
        const encoded = data.slice(data.indexOf(",") + 1);
        const bytes = Math.floor(encoded.length * 3 / 4) - (encoded.endsWith("==") ? 2 : encoded.endsWith("=") ? 1 : 0);
        if (bytes > 500_000) { alert("处理后的头像仍过大，请换一张图片"); return; }
        finish(data);
      };
      draw();
      cancel.focus();
    });
  }
  host.ZhikuAvatarCropper = { open };
})(globalThis);
