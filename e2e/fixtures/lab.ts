import { createApp, nextTick, type Component } from 'vue';

/** E2E lab 支持的宿主组件库 */
export type Lib =
  | 'antd'
  | 'antdv-next'
  | 'element'
  | 'vant'
  | 'antdv-next-mobile';

/** 桌面端组件库 */
export const DESKTOP_LIBS: readonly Lib[] = ['antd', 'antdv-next', 'element'];

/** 移动端组件库 */
export const MOBILE_LIBS: readonly Lib[] = ['vant', 'antdv-next-mobile'];

/** 全量组件库 */
export const ALL_LIBS: readonly Lib[] = [...DESKTOP_LIBS, ...MOBILE_LIBS];

/** lab 页面挂到 window 上的约定字段 */
export type LabWindow = Window & {
  __LAB_READY__?: boolean;
  __LAB_ERROR__?: string;
  __LAB__?: Record<string, any>;
};

/** 读取 lab 页查询参数 */
export const readParams = (): URLSearchParams =>
  new URLSearchParams(location.search);

/** 读取 `?lib=` 参数，非法值回退默认组件库 */
export const readLib = (fallback: Lib = 'antd'): Lib => {
  const value = readParams().get('lib');
  return (ALL_LIBS as readonly string[]).includes(value ?? '')
    ? (value as Lib)
    : fallback;
};

/**
 * 加载指定组件库的 Pro 包与宿主样式
 *
 * @description 按组件库分别引入宿主样式并动态导入包源码；`antdv-next` 为 CSS-in-JS，无需样式入口。
 *
 * @param lib - 组件库标识
 * @returns 对应包的模块命名空间
 */
export const loadProPackage = async (lib: Lib): Promise<any> => {
  if (lib === 'antd') {
    await import('ant-design-vue/dist/reset.css');
    return import('../../packages/antd-vue-pro/src');
  }
  if (lib === 'antdv-next') {
    return import('../../packages/antdv-next-pro/src');
  }
  if (lib === 'element') {
    await import('element-plus/dist/index.css');
    return import('../../packages/element-plus-pro/src');
  }
  if (lib === 'antdv-next-mobile') {
    await import('@antdv-next/mobile/style.css');
    return import('../../packages/antdv-next-mobile-pro/src');
  }
  await import('vant/lib/index.css');
  return import('../../packages/vant-pro/src');
};

/**
 * 标记 lab 就绪
 *
 * @description 依次等待 Vue 更新、字体加载与两帧渲染，供 Playwright 等待稳定布局后断言。
 */
export const markLabReady = async () => {
  await nextTick();
  try {
    await document.fonts?.ready;
  } catch {
    /* 字体接口不可用时直接进入帧等待 */
  }
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  (window as LabWindow).__LAB_READY__ = true;
};

/**
 * 挂载 lab 根组件并暴露测试操作句柄
 *
 * @param Root - 根组件
 * @param api - 挂到 `window.__LAB__` 的测试操作
 */
export const mountLab = async (
  Root: Component,
  api: Record<string, any> = {}
) => {
  createApp(Root).mount('#app');
  (window as LabWindow).__LAB__ = api;
  await markLabReady();
};

/** 记录 lab 初始化失败，供 E2E 断言页面未报错 */
export const reportLabError = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  (window as LabWindow).__LAB_ERROR__ = message;
  document.body.setAttribute('data-lab-error', message);
};

/** 启动 lab：初始化失败时写回错误标记 */
export const runLab = (setup: () => Promise<void>) => {
  setup().catch(reportLabError);
};
