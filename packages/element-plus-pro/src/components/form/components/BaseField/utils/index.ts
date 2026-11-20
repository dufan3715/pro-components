import type { Field } from '../../../types';

/**
 * 解析字段的 Provider 默认属性
 *
 * @description 仅字符串组件名取注入值；组件对象无注入配置，返回空对象。
 *
 * @param field - 字段配置项
 * @param injectProps - 该组件名对应的 Provider 注入默认值
 * @returns 初始属性
 */
export const getInitProps = (
  field: Field,
  injectProps: Record<string, any> = {}
): Record<string, any> => {
  const { _localPlaceholderKey, _localTitleKey, ...props } = injectProps;
  const { component } = field as any;
  return typeof component === 'string' ? props : {};
};

/** 已告警过的未知组件名（模块级去重集合） */
const warnedUnknownComponents = new Set<string>();

/**
 * 未识别组件名的降级告警
 *
 * @description 同一组件名仅告警一次，提示注册 componentMap 或 ProComponentProvider。
 * @param {string} name - 未识别的组件类型名
 */
export function warnUnknownComponent(name: string) {
  if (warnedUnknownComponents.has(name)) return;
  warnedUnknownComponents.add(name);
  console.warn(
    `[pro-components] 未识别的组件类型 "${name}"，已降级为原生元素渲染。如为自定义组件请在 componentMap 或 ProComponentProvider 中注册。`
  );
}
