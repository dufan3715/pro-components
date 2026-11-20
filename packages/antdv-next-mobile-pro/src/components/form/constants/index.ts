import {
  Input,
  TextArea,
  InputPassword,
  InputSearch,
  InputNumber,
  InputOTP,
  Select,
  Cascader,
  Picker,
  DatePicker,
  TimePicker,
  Calendar,
  Checkbox,
  CheckboxGroup,
  RadioGroup,
  Switch,
  Slider,
  Rate,
  Selector,
  Segmented,
  Upload,
  Signature,
} from '../../../shared/ui';

// prettier-ignore
/**
 * FormItem 插槽名称列表
 *
 * @description 用于在字段配置中透传 FormItem 的插槽。
 */
export const FORM_ITEM_SLOT_KEYS = ['label', 'help', 'extra', 'arrow'] as const;

// prettier-ignore
/**
 * 内置组件映射表
 *
 * @description antdv-next mobile 内置支持的组件类型映射。
 * 每个 key 对应 Field 配置中 `component` 可使用的字符串值，
 * value 为实际渲染的宿主组件。
 *
 * @public
 */
export type BaseComponentMap = {
  'input': typeof Input;
  'textarea': typeof TextArea;
  'input-password': typeof InputPassword;
  'input-search': typeof InputSearch;
  'input-number': typeof InputNumber;
  'input-otp': typeof InputOTP;
  'select': typeof Select;
  'cascader': typeof Cascader;
  'picker': typeof Picker;
  'date-picker': typeof DatePicker;
  'time-picker': typeof TimePicker;
  'calendar': typeof Calendar;
  'checkbox-group': typeof CheckboxGroup;
  'checkbox': typeof Checkbox;
  'radio-group': typeof RadioGroup;
  'switch': typeof Switch;
  'slider': typeof Slider;
  'rate': typeof Rate;
  'selector': typeof Selector;
  'segmented': typeof Segmented;
  'upload': typeof Upload;
  'signature': typeof Signature;
};

/**
 * 组件映射扩展接口
 *
 * @description 通过 TypeScript 声明合并添加自定义组件。
 *
 * @example
 * ```ts
 * declare module '@qin-ui/antdv-next-mobile-pro' {
 *   interface ComponentMap {
 *     'my-custom': typeof MyComponent;
 *   }
 * }
 * ```
 *
 * @public
 */
export interface ComponentMap {} // eslint-disable-line @typescript-eslint/no-empty-object-type

/**
 * 组件名称联合类型
 *
 * @description 所有支持的组件名称，含内置组件名、声明合并扩展名与 `custom`。
 *
 * @public
 */
export type ComponentName =
  | keyof BaseComponentMap
  | keyof ComponentMap
  | 'custom';

/**
 * 根据组件名获取组件类型
 *
 * @template K - 组件名称
 */
export type GetComponentType<K extends ComponentName> =
  K extends keyof ComponentMap
    ? ComponentMap[K]
    : K extends keyof BaseComponentMap
      ? BaseComponentMap[K]
      : never;

// prettier-ignore
/**
 * 组件名称到 antdv-next mobile 组件的映射
 *
 * @description ProForm 通过此映射将 Field 配置中的 component 字符串解析为实际 Vue 组件。
 * 例如 `component: 'input'` → `Input`, `component: 'select'` → `Select`。
 *
 * @public
 */
export const componentMap: BaseComponentMap = {
  'input': Input,
  'textarea': TextArea,
  'input-password': InputPassword,
  'input-search': InputSearch,
  'input-number': InputNumber,
  'input-otp': InputOTP,
  'select': Select,
  'cascader': Cascader,
  'picker': Picker,
  'date-picker': DatePicker,
  'time-picker': TimePicker,
  'calendar': Calendar,
  'checkbox-group': CheckboxGroup,
  'checkbox': Checkbox,
  'radio-group': RadioGroup,
  'switch': Switch,
  'slider': Slider,
  'rate': Rate,
  'selector': Selector,
  'segmented': Segmented,
  'upload': Upload,
  'signature': Signature,
};

// inject keys
export { InjectionFormKey, InjectionFormSlotsKey } from '../../../shared/core';
