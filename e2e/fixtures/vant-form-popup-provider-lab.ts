import { defineComponent, h } from 'vue';
import { loadProPackage, mountLab, runLab } from './lab';

const fields: Record<string, any>[] = [
  {
    path: 'city',
    label: '城市',
    component: 'picker',
    popup: true,
    columns: [
      { text: '杭州', value: 'Hangzhou' },
      { text: '宁波', value: 'Ningbo' },
    ],
  },
];

runLab(async () => {
  const { ProComponentProvider, ProForm, useForm } =
    await loadProPackage('vant');
  const form = useForm({ city: [] }, fields);

  const Root = defineComponent({
    name: 'VantFormPopupProviderLab',
    setup() {
      return () =>
        h(
          ProComponentProvider as any,
          {
            componentVars: {
              'pro-field-popup': {
                confirmText: '完成',
                cancelText: '返回',
              },
            },
          },
          { default: () => h(ProForm as any, { form }) }
        );
    },
  });

  await mountLab(Root, {
    getValue: (path: string) => form.getFormData(path),
  });
});
