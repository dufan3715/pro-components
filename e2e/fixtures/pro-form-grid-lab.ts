import { defineComponent, h } from 'vue';
import { loadProPackage, mountLab, readLib, runLab } from './lab';

const lib = readLib('antd');

const fields = Array.from({ length: 6 }, (_, index) => ({
  path: `field${index + 1}`,
  label: `字段${index + 1}`,
  component: 'input',
  ...(lib === 'element' ? { clearable: false } : { allowClear: false }),
  xs: 24,
  md: 12,
  lg: 8,
}));

runLab(async () => {
  const { ProForm, useForm } = await loadProPackage(lib);
  const form = useForm(
    Object.fromEntries(fields.map(field => [field.path, ''])),
    fields as any
  );

  const Root = defineComponent({
    name: 'ProFormGridLab',
    setup() {
      return () =>
        h(ProForm as any, {
          form,
          grid: { gutter: [16, 16] },
        });
    },
  });

  await mountLab(Root);
});
