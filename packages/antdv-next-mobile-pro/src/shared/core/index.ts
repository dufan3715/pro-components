/**
 * 统一 re-export @qin-ui/pro-components-core，包内所有文件通过此文件引入 core 内容。
 */
export {
  // hooks
  useForm,
  createFormProxy,
  useFields,
  useFormData,
  useFormRef,
  useReactiveAttrs,
  // 字段标识
  resolveFieldIdentity,
  DEFAULT_FIELD_IDENTITY_KEYS,
  // injection keys
  InjectionFormKey,
  InjectionFormSlotsKey,
  // utils
  getObject,
  mergeComponentVars,
  omitBy,
  get,
  set,
  normalizePathKey,
  toPath,
  camelizeProperties,
  cloneDeep,
  pick,
  omit,
  isPlainObject,
  isObjectItem,
  isPromise,
  callListeners,
  // locale
  localePacks,
  zhCN,
  zhTW,
  enUS,
  format,
  resolveLocaleName,
  type ProLocale,
  type ProLocaleName,
  type ProLocaleKey,
  // types
  type AdditionalMethods,
  type Data,
  type Path,
  type Paths,
  type KeyExpandString,
  type ExtendWithAny,
  type DeepPartial,
  type Fields,
  type Form,
  type UseFieldsReturn,
  type UseFormDataReturn,
  type UseFormRefReturn,
} from '@qin-ui/pro-components-core';
