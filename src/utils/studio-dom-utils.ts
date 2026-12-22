/**
 * 日月同辉 (SunMoonGlow) - 编辑器内联样式 / DOM 片段工具
 *
 * 本模块只包含不读取模块级状态（st / save / draw）的纯 DOM 操作函数，
 * 用于富文本编辑器的内联样式剥离、克隆与片段内容判断。
 */

/** 剥掉容器内所有 span[style]/mark/font 上的指定内联样式（无样式时上提文本节点） */
export function stripInlineProp(container: ParentNode, prop: string): void {
  container.querySelectorAll('span[style], mark, font').forEach(node => {
    const el = node as HTMLElement;
    if (el.tagName === 'MARK' && prop === 'background-color') {
      const parent = el.parentNode;
      if (!parent) return;
      while (el.firstChild) parent.insertBefore(el.firstChild, el);
      parent.removeChild(el);
      return;
    }
    if (el.tagName === 'FONT' && prop === 'color') {
      el.removeAttribute('color');
      if (!el.attributes.length) {
        const parent = el.parentNode;
        if (!parent) return;
        while (el.firstChild) parent.insertBefore(el.firstChild, el);
        parent.removeChild(el);
      }
      return;
    }
    if (el.tagName === 'MARK') return;
    el.style.removeProperty(prop);
    if (prop === 'background-color') el.style.removeProperty('background');
    if (!el.getAttribute('style')?.trim()) {
      const parent = el.parentNode;
      if (!parent) return;
      while (el.firstChild) parent.insertBefore(el.firstChild, el);
      parent.removeChild(el);
    }
  });
}

/** 判断元素是否带指定内联样式 */
export function hasInlineProp(el: HTMLElement, prop: string): boolean {
  if (el.tagName === 'MARK') return prop === 'background-color';
  if (el.tagName === 'FONT') return prop === 'color' && !!el.getAttribute('color');
  if (el.tagName !== 'SPAN') return false;
  if (prop === 'background-color') return !!(el.style.backgroundColor || el.style.background);
  return !!el.style.getPropertyValue(prop);
}

/** 克隆元素外壳但不带指定内联样式；若克隆后无任何属性则返回 null */
export function cloneInlineShellWithoutProp(el: HTMLElement, prop: string): HTMLElement | null {
  if (el.tagName === 'MARK' && prop === 'background-color') return null;
  if (el.tagName === 'FONT' && prop === 'color') {
    const cloned = el.cloneNode(false) as HTMLElement;
    cloned.removeAttribute('color');
    return cloned.attributes.length ? cloned : null;
  }
  const cloned = el.cloneNode(false) as HTMLElement;
  cloned.style.removeProperty(prop);
  if (prop === 'background-color') cloned.style.removeProperty('background');
  if (!cloned.getAttribute('style')?.trim()) cloned.removeAttribute('style');
  return cloned.attributes.length ? cloned : null;
}

/** 判断 DOM 片段是否有可见内容（文本 / 图片 / 换行） */
export function fragHasContent(frag: DocumentFragment): boolean {
  if (!frag.childNodes.length) return false;
  if ((frag.textContent || '').length > 0) return true;
  return !!frag.querySelector('img,br,hr');
}
