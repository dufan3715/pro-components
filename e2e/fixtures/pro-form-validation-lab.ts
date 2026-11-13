import { defineComponent, h } from 'vue';
import { loadProPackage, mountLab, readLib, runLab } from './lab';

const lib = readLib('antd');
const isElement = lib === 'element';

const clearOff = () =>
  isElement ? { clearable: false } : { allowClear: false };

const inputField = (
  path: string,
  label: string,
  extra: Record<string, any> = {}
) => ({
  path,
  label,
  component: 'input',
  ...clearOff(),
  componentDataAttrs: { 'data-testid': `control-${path}` },
  ...extra,
});

const fields: Record<string, any>[] = [
  inputField('title', '标题', {
    rules: [{ required: true, message: '标题必填' }],
  }),
  inputField('slotField', '插槽字段', {
    slots: {
      label: () => h('span', { 'data-testid': 'slot-label' }, '标签插槽'),
      extra: () => h('span', { 'data-testid': 'slot-extra' }, '额外说明'),
      help: () => h('span', { 'data-testid': 'slot-help' }, '帮助文本'),
    },
  }),
  inputField('autoLinkField', '自动校验', {
    autoLink: false,
    rules: [{ min: 3, message: '至少 3 个字符' }],
  }),
  inputField('blurField', '失焦校验', {
    validateTrigger: 'blur',
    rules: [{ required: true, message: '失焦必填' }],
  }),
  inputField('firstField', '首条规则', {
    validateFirst: true,
    rules: [
      { required: true, message: 'REQ' },
      { min: 5, message: 'MIN' },
    ],
  }),
  {
    path: 'selectField',
    label: '选择',
    component: 'select',
    options: [
      { label: '选项A', value: 'a' },
      { label: '选项B', value: 'b' },
    ],
    ...clearOff(),
    componentDataAttrs: { 'data-testid': 'control-select' },
  },
];

runLab(async () => {
  const { ProForm, useForm } = await loadProPackage(lib);
  const form = useForm(
    {
      title: '',
      slotField: '',
      autoLinkField: '',
      blurField: '',
      firstField: '',
      selectField: undefined,
    },
    fields as any
  );

  const api = {
    submit: () =>
      (
        document.querySelector('[data-testid="submit"]') as HTMLButtonElement
      )?.click(),
    getValue: (path: string) => form.getFormData(path),
    activeTestId: () =>
      document.activeElement
        ?.closest('[data-testid]')
        ?.getAttribute('data-testid') ?? null,
  };

  const Root = defineComponent({
    name: 'ProFormValidationLab',
    setup() {
      return () =>
        h(
          ProForm as any,
          { form },
          {
            default: () =>
              h('button', { 'data-testid': 'submit', type: 'submit' }, '提交'),
          }
        );
    },
  });

  await mountLab(Root, api);
});
