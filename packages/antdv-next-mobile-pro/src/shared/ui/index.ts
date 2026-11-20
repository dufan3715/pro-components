import { FormItem } from '@antdv-next/mobile';

export {
  Form,
  FormItem,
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
  Drawer,
  Popup,
  type FormProps,
  type FormItemProps,
  type FormItemInstance,
  type FormInstance,
  type Locale,
  type ValidateStatus,
  type DrawerProps,
  type DrawerPlacement,
  type PopupProps,
  type PopupPlacement,
  type VueNode,
} from '@antdv-next/mobile';

/**
 * 宿主组件上下文读取
 *
 * @description 宿主 `useConfig` 的别名，返回 ConfigProvider 上下文的响应式引用。
 */
export { useConfig as useHostConfig } from '@antdv-next/mobile';

/**
 * 宿主文案读取
 *
 * @description 宿主 `useLocale` 的别名，按组件名返回该组件的语言包（取值为 `ComputedRef`）。
 */
export { useLocale as useHostLocale } from '@antdv-next/mobile';

/**
 * 宿主禁用上下文读取
 *
 * @description 宿主 `useDisabled` 的别名，按 `props.disabled` > Form > ConfigProvider 的顺序解析禁用状态。
 */
export { useDisabled as useHostDisabled } from '@antdv-next/mobile';

/**
 * 宿主 FormItem 输入上下文读取
 *
 * @description 返回当前 FormItem 下发的 `status` / `id` / `onFieldChange` / `onFieldBlur`。
 */
export { useFormItemInputContext } from '@antdv-next/mobile';

const _formItemProps = (FormItem as any).props || {};

/** 宿主 FormItem 的静态 props 快照（字段属性分流键名白名单用） */
export const formItemProps = () => _formItemProps;
