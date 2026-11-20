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
  {
    path: 'city',
    label: '城市',
    component: 'picker',
    popup: true,
    columns: [
      { text: '杭州', value: 'Hangzhou' },
      { text: '宁波', value: 'Ningbo' },
    ],
    displayRender: (ctx: any) =>
      h(
        'div',
        { class: 'lab-city-chips' },
        (ctx.value ?? []).map((value: string) =>
          h('span', { class: 'lab-city-chip' }, value)
        )
      ),
  },
  {
    path: 'toolbarCity',
    label: '工具栏城市',
    component: 'picker',
    popup: true,
    showToolbar: true,
    columns: [
      { text: '杭州', value: 'Hangzhou' },
      { text: '宁波', value: 'Ningbo' },
    ],
  },
  {
    path: 'guarded',
    label: '受控',
    component: 'picker',
    popup: true,
    columns: [],
    rules: [{ required: true, message: '请选择受控' }],
  },
];

runLab(async () => {
  const { ProForm, useForm } = await loadProPackage('vant');
  const form = useForm(
    {
      education: [],
      birthday: [],
      remark: '',
      city: [],
      toolbarCity: [],
      guarded: [],
    },
    fields
  );

  const api = {
    getValue: (path: string) => form.getFormData(path),
    visible: () => form.formPopup.visible.value,
    dispose: () => form.formPopup.dispose(),
  };

  const Root = defineComponent({
    name: 'VantFormPopupLab',
    setup() {
      return () => h(ProForm as any, { form });
    },
  });

  await mountLab(Root, api);
});
