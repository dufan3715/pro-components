<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { Button, Space } from '@antdv-next/mobile';
import { ProForm, useForm } from '@qin-ui/antdv-next-mobile-pro';

type FormData = {
  maritalStatus: string;
  spouseName: string;
  spouseAge: number;
  spousePhone: string;
};

const result = ref('');

const form = useForm<FormData>(
  {
    maritalStatus: 'unmarried',
    spouseName: '',
    spouseAge: 30,
    spousePhone: '',
  },
  [
    {
      path: 'maritalStatus',
      label: '婚姻状况',
      component: 'radio-group',
      options: [
        { label: '未婚', value: 'unmarried' },
        { label: '已婚', value: 'married' },
      ],
    },
    {
      path: 'spouseName',
      label: '配偶姓名',
      component: 'input',
      placeholder: '请输入配偶姓名',
      // [!code highlight]
      // 方式 1：使用 computed 关联依赖
      hidden: computed(
        (): boolean => form.formData.maritalStatus !== 'married'
      ),
    },
    {
      path: 'spouseAge',
      label: '配偶年龄',
      component: 'input-number',
      // [!code highlight]
      // 方式 2：使用 computed 驱动禁用状态（也可用 ref）
      disabled: computed(
        (): boolean => form.formData.maritalStatus !== 'married'
      ),
    },
    {
      path: 'spousePhone',
      label: '配偶电话',
      component: 'input',
      type: 'tel',
      inputmode: 'tel',
      placeholder: '请输入配偶电话',
    },
  ]
);

const { formData, formRef, setField } = form;

watch(
  () => formData.maritalStatus,
  val => {
    // [!code highlight]
    // 方式 3：使用 watch 动态调整字段配置
    setField('spousePhone', { hidden: val !== 'married' });
  },
  { immediate: true }
);

const onFinish = (values: FormData) => {
  result.value = `提交成功：${JSON.stringify(values)}`;
};

const reset = () => {
  formRef.value?.resetFields();
  result.value = '';
};
</script>

<template>
  <div class="demo-wrapper">
    <ProForm :form="form" mode="card" @finish="onFinish">
      <div class="demo-actions">
        <Space>
          <Button @click="reset">重置</Button>
          <Button type="primary" html-type="submit">提交</Button>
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
