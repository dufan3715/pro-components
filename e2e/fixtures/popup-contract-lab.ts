import { defineComponent, h } from 'vue';
import { loadProPackage, mountLab, readLib, runLab, type Lib } from './lab';

const lib = readLib('vant') as Lib;
const isMobile = lib === 'antdv-next-mobile';

// 两包的 Picker 列结构不同：vant 为扁平列，antdv-next mobile 为「列数组」
const columns = isMobile
  ? [
      [
        { label: 'A', value: 'A' },
        { label: 'B', value: 'B' },
      ],
    ]
  : [
      { text: 'A', value: 'A' },
      { text: 'B', value: 'B' },
    ];

const fields: Record<string, any>[] = [
  {
    path: 'choices',
    label: '选择',
    component: 'picker',
    popup: true,
    columns,
  },
  {
    path: 'rendered',
    label: '渲染',
    component: 'picker',
    popup: true,
    columns,
    displayRender: (ctx: any) =>
      h(
        'div',
        { class: 'contract-chips' },
        (ctx.value ?? []).map((value: string) =>
          h('span', { class: 'contract-chip' }, value)
        )
      ),
  },
  {
    path: 'guarded',
    label: '受控',
    component: 'picker',
    popup: true,
    columns: isMobile ? [[]] : [],
    rules: [{ required: true, message: '请选择受控' }],
  },
  {
    path: 'defaultPopup',
    label: '默认',
    component: 'picker',
    columns,
  },
  {
    path: 'disabledClear',
    label: '禁用清空',
    component: 'picker',
    popup: true,
    columns,
    disabled: true,
    ...(isMobile ? { allowClear: true } : { clearable: true }),
  },
];

runLab(async () => {
  const { ProForm, useForm } = await loadProPackage(lib);
  const form = useForm(
    {
      choices: [],
      rendered: [],
      guarded: [],
      defaultPopup: [],
      disabledClear: [],
    },
    fields
  );

  const api = {
    getValue: (path: string) => form.getFormData(path),
    setDraft: (value: unknown) => {
      form.formPopup.updateValue(value);
    },
    visible: () => form.formPopup.visible.value,
    phase: () => (form.formPopup as any)._phase.value,
    dispose: () => form.formPopup.dispose(),
  };

  const Root = defineComponent({
    name: 'PopupContractLab',
    setup() {
      return () => h(ProForm as any, { form });
    },
  });

  await mountLab(Root, api);
});
