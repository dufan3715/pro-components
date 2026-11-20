/**
 * antdv-next-mobile-pro locale 模块
 *
 * @description 提供 useLocale 组合式函数与语言包。
 * 语言自动跟随宿主 ConfigProvider 的 locale 切换，
 * 也可通过 ProComponentProvider 的 `locale` prop 覆盖任意文案。
 */
import {
  computed,
  inject,
  toValue,
  type InjectionKey,
  type MaybeRef,
} from 'vue';
import {
  format,
  localePacks,
  resolveLocaleName,
  zhCN,
  zhTW,
  enUS,
  type ProLocaleKey as CoreProLocaleKey,
  type ProLocaleName,
} from '../shared/core';
import { useHostConfig, useHostLocale } from '../shared/ui';

export { zhCN, zhTW, enUS };

/** 适配层补充的表单占位符文案 key */
export type MobileLocaleKey =
  | 'picker.placeholder'
  | 'datePicker.placeholder'
  | 'timePicker.placeholder'
  | 'cascader.placeholder';

/** 本包可用的文案 key：core 内置 key 与适配层补充 key 的并集 */
export type ProLocaleKey = CoreProLocaleKey | MobileLocaleKey;

/** 语言包形状：本包全部 key 的文案 */
export type ProLocale = Record<ProLocaleKey, string>;

export type { ProLocaleName };

/** ProComponentProvider 通过该 key 注入局部覆盖文案 */
export const LOCALE_INJECT_KEY: InjectionKey<
  MaybeRef<Partial<ProLocale> | undefined>
> = Symbol('pro-locale');

/**
 * 获取响应式 locale 文案
 *
 * @description 返回 `t` 翻译函数与当前语言名。
 * `t` 在 computed / 模板中调用时会随宿主语言切换自动更新；
 * 文案取值顺序为 Provider 覆盖 > 宿主语言包 > key 本身。
 * 仅在组件 setup 内调用时生效。
 *
 * @returns
 * - `t(key, params?)` - 翻译函数，支持 `{placeholder}` 参数
 * - `lang` - 当前解析出的语言名（'zh-CN' | 'zh-TW' | 'en-US'）
 *
 * @example
 * ```ts
 * const { t } = useLocale();
 * t('input.placeholder') // '请输入' / '請輸入' / 'Please enter'
 * ```
 */
export const useLocale = () => {
  const config = useHostConfig();
  const input = useHostLocale('Input');
  const select = useHostLocale('Select');
  const picker = useHostLocale('Picker');
  const datePicker = useHostLocale('DatePicker');
  const timePicker = useHostLocale('TimePicker');
  const cascader = useHostLocale('Cascader');
  const override = inject(LOCALE_INJECT_KEY, undefined);

  const lang = computed<ProLocaleName>(() =>
    resolveLocaleName(config.locale.value.locale)
  );
  const pack = computed<ProLocale>(() => ({
    ...localePacks[lang.value],
    'input.placeholder': input.value.placeholder,
    'select.placeholder': select.value.placeholder,
    'picker.placeholder': picker.value.placeholder,
    'datePicker.placeholder': datePicker.value.placeholder,
    'timePicker.placeholder': timePicker.value.placeholder,
    'cascader.placeholder': cascader.value.placeholder,
  }));

  const t = (key: string, params?: Record<string, string | number>): string => {
    const overrides = toValue(override) as Record<string, string> | undefined;
    const text =
      overrides?.[key] ?? (pack.value as Record<string, string>)[key];
    return format(text ?? key, params);
  };

  return { t, lang };
};
