import type {
  FormPopup,
  FormPopupInternal,
} from '../../src/components/form/hooks/useFormPopup';

/** 测试内部状态时读取下划线成员 */
export const asInternal = (popup: FormPopup) => popup as FormPopupInternal;
