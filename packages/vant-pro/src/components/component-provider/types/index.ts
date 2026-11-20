import type { Base, FieldPopupConfig } from '../../form/types';
import type { ProFormProps } from '../../form/components';
import type { AllowedComponentProps } from 'vue';
import type { GetComponentType, ComponentName } from '../../form/constants';
import type { ComponentProps } from 'vue-component-type-helpers';
import type { FieldProps, FormProps } from 'vant';

type PP<T extends Record<string, any>> = Partial<T & AllowedComponentProps>;

type LocalizedDefaultMeta = {
  /** 本地化占位符 key；二元组表示 start / end */
  _localPlaceholderKey?: string | [string, string];
  /** 本地化标题 key */
  _localTitleKey?: string;
};

type FieldLayerProps = Pick<FieldProps, 'placeholder' | 'clearable'>;

type FP<T extends Record<string, any>> = Partial<
  T &
    Pick<
      Base,
      | 'valueFormatter'
      | 'displayFormatter'
      | 'componentContainer'
      | 'modelProp'
      | 'popup'
    > &
    FieldLayerProps &
    LocalizedDefaultMeta & {
      /**
       * 弹层确认事件的处理器属性名
       *
       * @description 缺省为 `onConfirm`；组件确认事件名不同时由 Provider 覆盖。
       */
      popupConfirmEventName?: string;
      /**
       * 弹层取消事件的处理器属性名
       *
       * @description 缺省为 `onCancel`；组件取消事件名不同时由 Provider 覆盖。
       */
      popupCancelEventName?: string;
      /**
       * 弹层确认事件的载荷适配
       *
       * @description 从控件确认事件参数中提取要写回草稿的值；缺省不写回。
       */
      popupConfirmPayload?: (args: any[]) => any;
    } & AllowedComponentProps
>;

/** 各组件的全局默认属性类型：键为组件名，值为该组件可注入的默认属性 */
export type RequiredComponentVars = {
  /**
   * ProForm 全局默认属性
   *
   * @description `form` 不参与全局注入：由显式 `:form` 实例驱动。
   */
  'pro-form': PP<Omit<ProFormProps & FormProps, 'form'>>;
  /** 字段弹层全局默认属性 */
  'pro-field-popup': PP<Omit<FieldPopupConfig, 'footer'>>;
} & {
  [K in Exclude<ComponentName, 'custom'>]: FP<
    ComponentProps<GetComponentType<K>>
  >;
};

/**
 * 组件全局配置
 *
 * @description RequiredComponentVars 的 Partial 版本，作为 ProComponentProvider 的 `componentVars` 属性类型。
 *
 * @public
 */
export type ComponentVars = Partial<RequiredComponentVars>;
