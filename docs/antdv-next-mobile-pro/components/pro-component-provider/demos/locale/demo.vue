<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button, ConfigProvider, Space } from '@antdv-next/mobile';
import zhCN from '@antdv-next/mobile/locale/zh_CN';
import enUS from '@antdv-next/mobile/locale/en_US';
import {
  ProComponentProvider,
  ProForm,
  useForm,
} from '@qin-ui/antdv-next-mobile-pro';

type Lang = 'zh-CN' | 'en-US';

const lang = ref<Lang>('zh-CN');
// 通过宿主 ConfigProvider 切换语言，本包内置占位符随之切换
const hostLocale = computed(() => (lang.value === 'zh-CN' ? zhCN : enUS));

// 关闭时为 undefined：占位符完全跟随宿主语言
const textOverride = ref(false);
const overrideLocale = computed(() =>
  textOverride.value ? { 'input.placeholder': 'Type here' } : undefined
);

const form = useForm({ name: '', gender: undefined, city: [] }, [
  // 未显式设置 placeholder：兜底文案跟随宿主语言
  { path: 'name', label: '姓名', component: 'input' },
  {
    path: 'gender',
    label: '性别',
    component: 'select',
    options: [
      { label: '男', value: 'male' },
      { label: '女', value: 'female' },
    ],
    title: '选择性别',
    arrow: true,
    suffixIcon: null,
  },
  {
    path: 'city',
    label: '城市',
    component: 'picker',
    columns: [
      [
        { label: '杭州', value: 'hangzhou' },
        { label: '宁波', value: 'ningbo' },
      ],
    ],
    title: '选择城市',
    arrow: true,
    suffixIcon: null,
  },
]);
</script>

<template>
  <ConfigProvider :locale="hostLocale">
    <ProComponentProvider :locale="overrideLocale">
      <div class="demo-wrapper">
        <Space style="margin-bottom: 16px">
          <Button
            v-for="item in ['zh-CN', 'en-US'] as Lang[]"
            :key="item"
            :type="lang === item ? 'primary' : 'default'"
            size="small"
            @click="lang = item"
          >
            {{ item }}
          </Button>
          <Button size="small" @click="textOverride = !textOverride">
            {{ textOverride ? '关闭 locale 覆盖' : '开启 locale 覆盖' }}
          </Button>
        </Space>

        <ProForm :form="form" mode="card" />
      </div>
    </ProComponentProvider>
  </ConfigProvider>
</template>

<style scoped>
.demo-wrapper {
  max-width: 430px;
  padding: 16px;
  background: #f7f8fa;
  border-radius: 8px;
}
</style>
