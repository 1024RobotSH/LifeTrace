import { AttachmentServiceError } from "../attachments/attachment-service";
import { emotionalCopy } from "../../emotion";

/** 屏 40 / 41 需要弹窗呈现的附件失败；其余错误保留行内提示。 */
export type AttachmentFailure =
  | { kind: "decode"; code: string; message: string }
  | { kind: "quota"; code: string; message: string }
  | { kind: "other"; code: string; message: string };

export type DialogFailure = Extract<
  AttachmentFailure,
  { kind: "decode" | "quota" }
>;

/** 把服务层错误分类为 UI 可呈现的状态；不改写业务错误码。 */
export function classifyAttachmentError(error: unknown): AttachmentFailure {
  if (error instanceof AttachmentServiceError) {
    if (error.code === "decode-failed") {
      return { kind: "decode", code: error.code, message: error.message };
    }
    if (error.code === "quota-exceeded") {
      return { kind: "quota", code: error.code, message: error.message };
    }
    return { kind: "other", code: error.code, message: error.message };
  }
  if (error instanceof Error) {
    return { kind: "other", code: "unknown", message: error.message };
  }
  return {
    kind: "other",
    code: "unknown",
    message: emotionalCopy.attachmentSaveRetry,
  };
}

export type FailureDialogCopy = {
  icon: string;
  title: string;
  /** 多行正文，渲染时逐行 <br />。 */
  lines: string[];
  cancelLabel: string;
  confirmLabel: string;
  confirmAction: "retry" | "backup";
};

/** §7.2 #45 弹窗文案；与 UI 稿屏 40 / 41 对齐，配额文案不承诺「文字已存」（I-08 D-48）。 */
export const FAILURE_DIALOG_COPY: Record<
  DialogFailure["kind"],
  FailureDialogCopy
> = {
  decode: {
    icon: "📱",
    title: "这张照片暂时读不了",
    lines: [
      "当前浏览器无法解码 HEIC 格式。",
      "请在 iPhone 设置中改为「兼容性最佳」重拍，或先转换为 JPEG 再选择。",
    ],
    cancelLabel: "放弃这张",
    confirmLabel: "重新选择",
    confirmAction: "retry",
  },
  quota: {
    icon: "⚠️",
    title: "图片暂时存不下了",
    lines: [
      "文字记录不受影响，仍可照常保存 ✅",
      "但设备存储空间不足，图片上传已暂停。",
      "建议清理空间或先做一次备份。",
    ],
    cancelLabel: "稍后再传",
    confirmLabel: "去备份 💾",
    confirmAction: "backup",
  },
};

/** 屏 9 空状态的标准文案（§7.2 #44：温暖引导 + 新增入口）。 */
export const EMPTY_PAGE_COPY = {
  title: "这里还空空的 🐣",
  description:
    "点下面的按钮，写下第一条记录吧！\n每一个小小的痕迹，都值得被认真收藏 🌱",
  actionLabel: "＋ 记第一条",
} as const;

/** §7.1 #15 Toast 变体：普通深底 / 成功态薄荷深底。 */
export type ToastVariant = "info" | "success";

export function toastClassName(variant: ToastVariant): string {
  return variant === "success"
    ? "delight-toast is-success"
    : "delight-toast";
}

/** §16.2 五个底部 Tab 短名，供术语守卫与测试共用。 */
export const TAB_SHORT_NAMES = ["总览", "档案", "事件", "年度", "我的"] as const;

/** §16.6 文档级术语自检：现行代码/文档禁止出现的旧写法。 */
export const FORBIDDEN_GLOSSARY_TERMS = [
  "单一事实来源",
  "时迹 · LifeTrace",
  "时迹·LifeTrace",
  "LifeTrace 时迹",
  "关键事件 Cadence",
  "年度考核 KPI & Report",
] as const;
