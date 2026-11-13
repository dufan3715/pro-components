import { computed, defineComponent, h, ref } from 'vue';
import { loadProPackage, mountLab, readLib, runLab } from './lab';

const lib = readLib('antd');
const isElement = lib === 'element';

const clearOff = () =>
  isElement ? { clearable: false } : { allowClear: false };

const makeFields = () => [
  {
    path: 'title',
    label: '标题',
    component: 'input',
    ...clearOff(),
    componentDataAttrs: { 'data-testid': 'control-title' },
  },
  {
    path: 'required',
    label: '必填',
    component: 'input',
    rules: [{ required: true, message: '必填项' }],
    ...clearOff(),
    componentDataAttrs: { 'data-testid': 'control-required' },
  },
];

runLab(async () => {
  const { ProForm, useForm } = await loadProPackage(lib);
  const formA = useForm({ title: 'A', required: '' }, makeFields() as any);
  const formB = useForm({ title: 'B', required: '' }, makeFields() as any);
  const active = ref<'A' | 'B'>('A');
  const currentForm = computed(() => (active.value === 'A' ? formA : formB));

  const api = {
    getActive: () => active.value,
    getValue: (path: string) => currentForm.value.getFormData(path),
    fieldCount: () => currentForm.value.fields.value.length,
    swap: () => {
      active.value = active.value === 'A' ? 'B' : 'A';
    },
    addField: () =>
      currentForm.value.appendField(undefined, {
        path: 'dynamic',
        label: '动态字段',
        component: 'input',
        ...clearOff(),
        componentDataAttrs: { 'data-testid': 'control-dynamic' },
      } as any),
    deleteField: () => currentForm.value.deleteField('dynamic'),
    renameTitle: () =>
      currentForm.value.setField('title', { label: '新标题' } as any),
    submit: async () => {
      if (isElement) {
        await currentForm.value.formRef.value?.validate?.().catch(() => {});
        return;
      }
      (
        document.querySelector('form.pro-form') as HTMLFormElement | null
      )?.requestSubmit();
    },
  };

  const Root = defineComponent({
    name: 'ProFormRuntimeLab',
    setup() {
      return () =>
        h('div', [
          h(
            ProForm as any,
            { form: currentForm.value },
            {
              default: () =>
                h(
                  'button',
                  { 'data-testid': 'submit', type: 'submit' },
                  '提交'
                ),
            }
          ),
          h('div', { class: 'lab-actions' }, [
            h(
              'button',
              {
                'data-testid': 'swap-form',
                type: 'button',
                onClick: () => api.swap(),
              },
              '切换表单'
            ),
            h(
              'button',
              {
                'data-testid': 'add-field',
                type: 'button',
                onClick: () => api.addField(),
              },
              '添加字段'
            ),
            h(
              'button',
              {
                'data-testid': 'delete-field',
                type: 'button',
                onClick: () => api.deleteField(),
              },
              '删除字段'
            ),
            h(
              'button',
              {
                'data-testid': 'rename-title',
                type: 'button',
                onClick: () => api.renameTitle(),
              },
              '重命名字段'
            ),
          ]),
        ]);
    },
  });

  await mountLab(Root, api);
});
