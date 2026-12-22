/**
 * Svelte 组件宿主挂载与销毁辅助工具
 * 提供给 Obsidian ItemView / 页面局部无缝挂载 Svelte 组件
 */
export function mountSvelteComponent<T extends Record<string, any>>(
	Component: any,
	target: HTMLElement,
	props?: T
): { instance: any; destroy: () => void } {
	const instance = new Component({
		target,
		props: props || {},
	});

	return {
		instance,
		destroy: () => {
			try {
				instance.$destroy();
			} catch (e) {
				console.error("[日月同辉] Svelte 组件销毁异常:", e);
			}
		},
	};
}
