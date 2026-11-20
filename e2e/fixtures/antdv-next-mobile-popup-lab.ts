import { defineComponent, h } from 'vue';
import { loadProPackage, mountLab, runLab } from './lab';

const joinLabels = (vals: unknown) =>
  Array.isArray(vals) ? vals.join('、') : '';

const fields: Record<string, any>[] = [
  {
    path: 'hobbies',
    label: '爱好',
    component: 'checkbox-group',
    options: ['阅读', '运动', '音乐'],
    popup: true,
    allowClear: true,
    displayFormatter: joinLabels,
    rules: [{ type: 'array', required: true, message: '请选择爱好' }],
  },
  {
    path: 'skills',
    label: '技能',
    component: 'checkbox-group',
    options: ['前端', '后端', '设计'],
    popup: { title: '选择技能' },
    allowClear: true,
    displayRender: (ctx: any) =>
      h(
        'div',
        { class: 'lab-skill-chips' },
        (ctx.value ?? []).map((skill: string) =>
          h('span', { class: 'lab-skill-chip' }, skill)
        )
      ),
  },
  {
    path: 'city',
    label: '城市',
    component: 'checkbox-group',
    options: ['杭州', '宁波'],
    popup: true,
    disabled: true,
    displayFormatter: joinLabels,
  },
  {
    path: 'swipey',
    label: '手势',
    component: 'checkbox-group',
    options: ['X', 'Y'],
    popup: { swipeToClose: true },
    displayFormatter: joinLabels,
  },
  {
    path: 'guarded',
    label: '受控',
    component: 'checkbox-group',
    options: ['A', 'B'],
    popup: true,
    validateTrigger: 'blur',
    rules: [{ type: 'array', required: true, message: '请选择受控' }],
  },
];

runLab(async () => {
  const { ProForm, useForm } = await loadProPackage('antdv-next-mobile');
  const form = useForm(
    { hobbies: [], skills: [], city: [], swipey: [], guarded: [] },
    fields
  );

  const api = {
    getValue: (path: string) => form.getFormData(path),
    setValue: (path: string, value: unknown) => form.setFormData(path, value),
    visible: () => form.formPopup.visible.value,
    dispose: () => form.formPopup.dispose(),
  };

  const Root = defineComponent({
    name: 'MobileFormPopupLab',
    setup() {
      return () => h(ProForm as any, { form });
    },
  });

  await mountLab(Root, api);
});
