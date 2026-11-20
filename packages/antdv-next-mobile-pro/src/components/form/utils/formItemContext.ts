/**
 * 弹层字段的 FormItem 输入上下文处理
 *
 * @description 弹层展示区与弹层内草稿控件不参与 FormItem 的校验触发：
 * 展示区只回显，草稿值在确认前不写入 formData；确认写回后触发 change，关闭弹层后触发 blur。
 */
import { computed, getCurrentInstance, provide } from 'vue';
import { useFormItemInputContext } from '../../../shared/ui';

/**
 * 在父级链中查找 FormItem 提供的输入上下文注入 key
 *
 * @description 按上下文对象形态识别：`isFormItemInput === true` 且提供 `onFieldChange` 方法。
 *
 * @returns {symbol | undefined} 找到的注入 key，未找到时为 `undefined`
 */
const findFormItemInputContextKey = (): symbol | undefined => {
  let instance = getCurrentInstance() as any;
  while (instance) {
    // provides 通过原型链继承，需逐层遍历自身与祖先的注入表
    let provides = instance.provides as Record<PropertyKey, any> | undefined;
    while (provides) {
      for (const key of Object.getOwnPropertySymbols(provides)) {
        const value = provides[key];
        if (
          value &&
          typeof value === 'object' &&
          value.isFormItemInput === true &&
          typeof value.onFieldChange === 'function'
        ) {
          return key;
        }
      }
      provides = Object.getPrototypeOf(provides) as
        | Record<PropertyKey, any>
        | undefined;
    }
    instance = instance.parent;
  }
  return undefined;
};

/**
 * 为弹层展示区与草稿控件提供「展示态」输入上下文
 *
 * @description 保留 FormItem 的校验状态用于样式展示，屏蔽 `onFieldChange` / `onFieldBlur`，
 * 让校验只在确认写回（change）与关闭弹层（blur）时发生。
 */
export const provideDisplayFormItemInputContext = (): void => {
  const key = findFormItemInputContextKey();
  if (!key) return;
  const context = useFormItemInputContext();
  provide(key, {
    status: context.status,
    id: computed(() => undefined),
    onFieldChange: () => {},
    onFieldBlur: () => {},
    isFormItemInput: true,
  });
};
