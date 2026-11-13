import { defineComponent, h, markRaw } from 'vue';
import { loadProPackage, mountLab, readLib, runLab } from './lab';

const lib = readLib();
const isVant = lib === 'vant';
const isDesktop = lib !== 'vant';

/** 与文档 demo 同构的自定义控件：原生 input + attrs 透传 */
const RawInput = markRaw(
  defineComponent({
    name: 'RawInput',
    props: { value: { type: String, default: '' } },
    emits: ['update:value'],
    setup(props, { emit }) {
      return () =>
        h('input', {
          'data-testid': 'control-custom',
          class: 'lab-input',
          value: props.value ?? '',
          onInput: (event: Event) =>
            emit('update:value', (event.target as HTMLInputElement).value),
        });
    },
  })
);

/** 关闭宿主清空按钮，避免控件被 affix 包裹影响 DOM 断言 */
const clearOff = () =>
  lib === 'element' || lib === 'vant'
    ? { clearable: false }
    : { allowClear: false };

/** 控件 DOM 标记：antd / antdv-next / element 走 componentDataAttrs，vant 直接落字段属性 */
const controlMarker = (path: string) =>
  isVant
    ? { 'data-testid': `control-${path}` }
    : { componentDataAttrs: { 'data-testid': `control-${path}` } };

const inputField = (
  path: string,
  label: string,
  extra: Record<string, any> = {}
) => ({
  path,
  label,
  component: isVant ? 'field' : 'input',
  ...clearOff(),
  ...controlMarker(path),
  ...extra,
});

const fields: Record<string, any>[] = [
  inputField('title', '标题'),
  inputField('f1', '填充1'),
  inputField('f2', '填充2'),
  inputField('f3', '填充3'),
  inputField('f4', '填充4'),
  {
    path: 'custom',
    label: '自定义',
    component: RawInput,
    modelProp: 'value',
  },
  {
    path: 'slot',
    label: '插槽',
    component: isVant ? 'field' : 'input',
    modelProp: 'value',
    ...clearOff(),
  },
  ...(isDesktop
    ? [
        {
          path: 'select',
          label: '选项',
          component: 'select',
          options: [
            { label: '选项A', value: 'a' },
            { label: '选项B', value: 'b' },
          ],
          ...clearOff(),
          ...controlMarker('select'),
        },
      ]
    : []),
  inputField('tail', '末尾', {
    rules: [{ required: true, message: '末尾必填' }],
  }),
];

const initialData: Record<string, any> = {
  title: '',
  custom: '',
  slot: '',
  select: undefined,
  f1: '',
  f2: '',
  f3: '',
  f4: '',
  tail: '',
};

runLab(async () => {
  const pkg = await loadProPackage(lib);
  const { ProForm, useForm } = pkg;
  const form = useForm(initialData, fields);

  const formEl = () =>
    document.querySelector('form.pro-form') as HTMLFormElement | null;
  const scrollBox = () =>
    document.querySelector('[data-testid="scroll-box"]') as HTMLElement;
  const controlEl = (path: string) => {
    const el = document.querySelector(`[data-testid="control-${path}"]`);
    if (!el) return null;
    return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA'
      ? el
      : el.querySelector('input, textarea');
  };

  const formProps: Record<string, any> = isVant
    ? { scrollToError: true, scrollToErrorPosition: 'nearest' }
    : lib === 'element'
      ? { scrollToError: true, scrollIntoViewOptions: { block: 'nearest' } }
      : { scrollToFirstError: true };

  const api = {
    scrollTop: () => scrollBox()?.scrollTop ?? 0,
    resetScroll: () => {
      if (scrollBox()) scrollBox().scrollTop = 0;
    },
    scrollToField: (path: string) => {
      form.formRef.value?.scrollToField?.(path);
    },
    submit: async () => {
      if (lib === 'antd' || lib === 'antdv-next') {
        formEl()?.requestSubmit();
        return;
      }
      if (lib === 'vant') {
        form.formRef.value?.submit?.();
        return;
      }
      await form.formRef.value?.validate?.().catch(() => {});
    },
    getValue: (path: string) => form.getFormData?.(path),
    isFocused: (path: string) => controlEl(path) === document.activeElement,
  };

  const slots = {
    slot: (scoped: any) =>
      h('input', {
        'data-testid': 'control-slot',
        class: 'lab-input',
        id: scoped.id,
        value: scoped.value ?? '',
        onInput: (event: Event) =>
          scoped['onUpdate:value']?.((event.target as HTMLInputElement).value),
      }),
  };

  const Root = defineComponent({
    name: 'ProFormFieldLab',
    setup() {
      return () =>
        h('div', [
          h('div', { 'data-testid': 'scroll-box', class: 'lab-scroll' }, [
            h(ProForm, { form, ...formProps }, slots),
          ]),
          h('div', { class: 'lab-actions' }, [
            h(
              'button',
              {
                'data-testid': 'submit',
                type: 'button',
                onClick: () => api.submit(),
              },
              '提交'
            ),
          ]),
        ]);
    },
  });

  await mountLab(Root, api);
});
