import { defineComponent, h } from 'vue';
import { loadProPackage, mountLab, runLab } from './lab';

const fields: Record<string, any>[] = [
  {
    path: 'education',
    label: '学历',
    component: 'picker',
    popup: true,
    placeholder: '请选择学历',
    columns: [
      { text: '高中', value: 'high_school' },
      { text: '大专', value: 'college' },
      { text: '本科', value: 'bachelor' },
      { text: '硕士', value: 'master' },
    ],
  },
  {
    path: 'birthday',
    label: '出生日期',
    component: 'date-picker',
    popup: true,
    placeholder: '请选择出生日期',
  },
  {
    path: 'remark',
    label: '备注',
    component: 'field',
    type: 'text',
    placeholder: '请输入备注',
  },
];

runLab(async () => {
  const { ProForm, useForm } = await loadProPackage('vant');
  const form = useForm({ education: [], birthday: [], remark: '' }, fields);

  const api = {
    getValue: (path: string) => form.getFormData(path),
  };

  const Root = defineComponent({
    name: 'VantFormPopupLab',
    setup() {
      return () => h(ProForm as any, { form });
    },
  });

  await mountLab(Root, api);
});
