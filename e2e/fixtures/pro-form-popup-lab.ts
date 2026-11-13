import { defineComponent, h } from 'vue';
import { loadProPackage, mountLab, readLib, runLab } from './lab';

const lib = readLib('antd');
const isElement = lib === 'element';

const clearOff = () =>
  isElement ? { clearable: false } : { allowClear: false };

const inputField = (path: string, label: string) => ({
  path,
  label,
  component: 'input',
  ...clearOff(),
  componentDataAttrs: { 'data-testid': `control-${path}` },
});

const fields: Record<string, any>[] = [
  {
    path: 'category',
    label: '分类',
    component: 'select',
    options: [
      { label: '选项A', value: 'a' },
      { label: '选项B', value: 'b' },
    ],
    ...clearOff(),
    componentDataAttrs: { 'data-testid': 'control-category' },
  },
  {
    path: 'date',
    label: '日期',
    component: 'date-picker',
    ...clearOff(),
    componentDataAttrs: { 'data-testid': 'control-date' },
  },
  inputField('f1', '填充1'),
  inputField('f2', '填充2'),
  inputField('f3', '填充3'),
  inputField('f4', '填充4'),
];

runLab(async () => {
  const { ProForm, useForm } = await loadProPackage(lib);
  const form = useForm(
    { category: undefined, date: undefined, f1: '', f2: '', f3: '', f4: '' },
    fields as any
  );

  const api = {
    getValue: (path: string) => form.getFormData(path),
    scrollBox: () => {
      const box = document.querySelector(
        '[data-testid="scroll-box"]'
      ) as HTMLElement;
      if (box) box.scrollTop += 120;
    },
  };

  const Root = defineComponent({
    name: 'ProFormPopupLab',
    setup() {
      return () =>
        h('div', { 'data-testid': 'scroll-box', class: 'lab-scroll' }, [
          h(ProForm as any, { form }),
        ]);
    },
  });

  await mountLab(Root, api);
});
