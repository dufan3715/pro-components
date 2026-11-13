import { defineComponent, h, markRaw, ref } from 'vue';
import { loadProPackage, mountLab, readLib, runLab } from './lab';

const lib = readLib('antd');
const isElement = lib === 'element';

/** 包裹 FormItem 的容器：接收 path 上下文 */
const FormItemBox = markRaw(
  defineComponent({
    name: 'FormItemBox',
    props: { path: { type: String, default: '' } },
    setup(props, { slots }) {
      return () =>
        h(
          'div',
          {
            'data-testid': 'form-item-box',
            'data-path': props.path,
            style: { border: '1px solid #91caff', padding: '4px' },
          },
          slots.default?.()
        );
    },
  })
);

/** 包裹控件的容器：接收 path 上下文 */
const ComponentBox = markRaw(
  defineComponent({
    name: 'ComponentBox',
    props: { path: { type: String, default: '' } },
    setup(props, { slots }) {
      return () =>
        h(
          'div',
          {
            'data-testid': 'component-box',
            'data-path': props.path,
            style: { border: '1px dashed #faad14', padding: '2px' },
          },
          slots.default?.()
        );
    },
  })
);

const hidden = ref(true);
const disabled = ref(false);

const fields: Record<string, any>[] = [
  {
    path: 'title',
    label: '标题',
    component: isElement ? 'input' : 'input',
    ...(isElement ? { clearable: false } : { allowClear: false }),
    componentDataAttrs: { 'data-testid': 'control-title' },
  },
  {
    path: 'user',
    label: '用户信息',
    grid: true,
    fields: [
      {
        path: 'user.name',
        label: '姓名',
        component: 'input',
        span: 12,
        ...(isElement ? { clearable: false } : { allowClear: false }),
        componentDataAttrs: { 'data-testid': 'control-user-name' },
      },
      {
        path: 'user.email',
        label: '邮箱',
        component: 'input',
        span: 12,
        ...(isElement ? { clearable: false } : { allowClear: false }),
        componentDataAttrs: { 'data-testid': 'control-user-email' },
      },
    ],
  },
  {
    path: 'boxed',
    label: '容器包裹',
    component: 'input',
    formItemContainer: FormItemBox,
    componentContainer: ComponentBox,
    ...(isElement ? { clearable: false } : { allowClear: false }),
    componentDataAttrs: { 'data-testid': 'control-boxed' },
  },
  {
    path: 'hiddenField',
    label: '隐藏字段',
    component: 'input',
    hidden,
    ...(isElement ? { clearable: false } : { allowClear: false }),
    componentDataAttrs: { 'data-testid': 'control-hidden' },
  },
  {
    path: 'alwaysEnabled',
    label: '始终启用',
    component: 'input',
    disabled: false,
    ...(isElement ? { clearable: false } : { allowClear: false }),
    componentDataAttrs: { 'data-testid': 'control-always-enabled' },
  },
];

runLab(async () => {
  const { ProForm, useForm } = await loadProPackage(lib);
  const form = useForm(
    {
      title: '',
      user: { name: '', email: '' },
      boxed: '',
      hiddenField: '',
      alwaysEnabled: '',
    },
    fields
  );

  const api = {
    setDisabled: (value: boolean) => {
      disabled.value = value;
    },
    toggleHidden: () => {
      hidden.value = !hidden.value;
    },
    getValue: (path: string) => form.getFormData(path),
  };

  const Root = defineComponent({
    name: 'ProFormStructureLab',
    setup() {
      return () =>
        h('div', [
          h(ProForm as any, { form, disabled: disabled.value }),
          h('div', { style: { marginTop: '12px' } }, [
            h(
              'button',
              {
                'data-testid': 'toggle-disabled',
                type: 'button',
                onClick: () => api.setDisabled(!disabled.value),
              },
              '切换禁用'
            ),
            h(
              'button',
              {
                'data-testid': 'toggle-hidden',
                type: 'button',
                onClick: () => api.toggleHidden(),
              },
              '切换隐藏'
            ),
          ]),
        ]);
    },
  });

  await mountLab(Root, api);
});
