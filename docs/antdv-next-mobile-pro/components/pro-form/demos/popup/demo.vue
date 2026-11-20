<script setup lang="ts">
import { h, ref } from 'vue';
import { Button, Space } from '@antdv-next/mobile';
import { ProForm, useForm } from '@qin-ui/antdv-next-mobile-pro';

type FormData = {
  hobbies: string[];
  tags: string[];
  skills: string[];
};

const result = ref('');
const allTags = ['前端', '后端', '设计', '产品'];

/** 单元格摘要：数组按「、」连接 */
const joinLabels = (vals: unknown) =>
  Array.isArray(vals) ? vals.join('、') : '';

const form = useForm<FormData>({ hobbies: [], tags: [], skills: [] }, [
  {
    path: 'hobbies',
    label: '爱好',
    component: 'checkbox-group',
    options: ['阅读', '运动', '音乐', '摄影'],
    // [!code highlight]
    // 开启弹层：单元格只展示摘要，点击后在弹层内渲染复选框组
    popup: true,
    // 触发行展示清空按钮（数组字段清空为 []）
    allowClear: true,
    // 单元格摘要文本
    displayFormatter: joinLabels,
    rules: [{ type: 'array', required: true, message: '请选择爱好' }],
  },
  {
    path: 'tags',
    label: '技能标签',
    // 弹层属性：标题缺省取字段 label，可透传宿主 Popup 属性
    popup: { title: '选择技能标签' },
    displayFormatter: joinLabels,
  },
  {
    path: 'skills',
    label: '技能',
    component: 'checkbox-group',
    options: ['前端', '后端', '设计'],
    popup: { title: '选择技能' },
    allowClear: true,
    // [!code highlight]
    // 自定义展示区：可渲染任意 Vue 组件内容，ctx 提供 value/text/hasValue/open/clear
    displayRender: ctx =>
      h(
        'div',
        { class: 'skill-chips' },
        (ctx.value ?? []).map((skill: string) =>
          h('span', { class: 'skill-chip' }, skill)
        )
      ),
  },
]);

const { formData, formRef } = form;

/** 自定义插槽内容：弹层作用域的 value 为草稿值，回写走 onUpdate:value */
const toggleTag = (scope: any, tag: string) => {
  const current: string[] = Array.isArray(scope.value) ? scope.value : [];
  const next = current.includes(tag)
    ? current.filter(item => item !== tag)
    : [...current, tag];
  scope['onUpdate:value'](next);
};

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
      <!-- [!code highlight] -->
      <!-- 以字段 path 命名的插槽同样可以放进弹层 -->
      <template #tags="scoped">
        <div class="tag-list">
          <button
            v-for="tag in allTags"
            :key="tag"
            type="button"
            class="tag"
            :class="{ 'tag-active': (scoped.value || []).includes(tag) }"
            @click="toggleTag(scoped, tag)"
          >
            {{ tag }}
          </button>
        </div>
      </template>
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

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag {
  padding: 6px 14px;
  color: var(--am-color-text);
  font-size: var(--am-font-size);
  background: var(--am-color-fill-secondary);
  border: 1px solid transparent;
  border-radius: 999px;
  cursor: pointer;
}

.demo-wrapper :deep(.skill-chips) {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
}

.demo-wrapper :deep(.skill-chip) {
  padding: 2px 10px;
  color: var(--am-color-text-secondary);
  font-size: var(--am-font-size-sm);
  background: var(--am-color-fill-secondary);
  border-radius: 999px;
}

.tag-active {
  color: var(--am-color-primary);
  background: var(--am-color-primary-bg);
  border-color: var(--am-color-primary-border);
}
</style>
