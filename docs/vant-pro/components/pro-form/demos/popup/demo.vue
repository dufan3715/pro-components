<script setup lang="ts">
import { h, ref } from 'vue';
import { Button, Space } from 'vant';
import { ProForm, useForm } from '@qin-ui/vant-pro';

type FormData = {
  city: string[];
  toolbarCity: string[];
  customCity: string[];
  skills: string[];
};

const result = ref('');

const columns = [
  { text: '杭州', value: 'Hangzhou' },
  { text: '宁波', value: 'Ningbo' },
  { text: '温州', value: 'Wenzhou' },
];

const toLabel = (vals: unknown) =>
  (Array.isArray(vals) ? vals : [])
    .map(v => columns.find(item => item.value === v)?.text ?? v)
    .join('、');

const form = useForm<FormData>(
  { city: [], toolbarCity: [], customCity: [], skills: [] },
  [
    {
      path: 'city',
      label: '城市',
      component: 'picker',
      columns,
      displayFormatter: toLabel,
      rules: [{ required: true, message: '请选择城市' }],
    },
    {
      path: 'toolbarCity',
      label: '带工具栏',
      component: 'picker',
      // 恢复控件自带的取消/确定工具栏（默认被字段弹层接管）
      showToolbar: true,
      columns,
      displayFormatter: toLabel,
    },
    {
      path: 'customCity',
      label: '自定义操作栏',
      component: 'picker',
      columns,
      displayFormatter: toLabel,
      popup: {
        title: '选择常驻城市',
        confirmText: '完成',
        cancelText: '返回',
        footer: () =>
          h('p', { class: 'popup-tip' }, '确认后写回表单数据，取消不保留草稿'),
      },
    },
    {
      path: 'skills',
      label: '技能',
      component: 'picker',
      columns,
      displayFormatter: toLabel,
      // 自定义展示区：渲染任意组件内容
      displayRender: ctx =>
        h(
          'div',
          { class: 'popup-chips' },
          (ctx.value ?? []).map((value: string) =>
            h(
              'span',
              { class: 'popup-chip' },
              columns.find(item => item.value === value)?.text ?? value
            )
          )
        ),
    },
  ]
);

const { formData, formRef } = form;

const submit = async () => {
  try {
    await formRef.value?.validate();
    result.value = `提交成功：${JSON.stringify(formData)}`;
  } catch {
    result.value = '';
  }
};

const reset = () => {
  form.setFormData({ city: [], toolbarCity: [], customCity: [], skills: [] });
  formRef.value?.resetValidation();
  result.value = '';
};
</script>

<template>
  <div class="demo-wrapper">
    <ProForm :form="form">
      <div class="demo-actions">
        <Space>
          <Button @click="reset">重置</Button>
          <Button type="primary" @click="submit">提交</Button>
        </Space>
      </div>
    </ProForm>
    <div class="demo-result">表单数据：{{ formData }}</div>
    <div v-if="result" class="demo-result">{{ result }}</div>
  </div>
</template>

<style scoped>
.demo-wrapper {
  max-width: 430px;
  padding: 16px;
  overflow: hidden;
  background: #f7f8fa;
  border-radius: 8px;
}

.demo-actions {
  padding: 16px;
}

.demo-result {
  padding: 8px 16px;
  color: #666;
  font-size: 12px;
  word-break: break-all;
}
</style>

<style>
.popup-tip {
  margin: 0;
  color: #969799;
  font-size: 12px;
  text-align: center;
}

.popup-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
}

.popup-chip {
  padding: 2px 10px;
  color: #646566;
  font-size: 12px;
  background: #f2f3f5;
  border-radius: 999px;
}
</style>
