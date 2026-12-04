import { AttachmentServiceError } from "../attachments/attachment-service";
import {
  classifyAttachmentError,
  EMPTY_PAGE_COPY,
  FAILURE_DIALOG_COPY,
  FORBIDDEN_GLOSSARY_TERMS,
  TAB_SHORT_NAMES,
  toastClassName,
} from "./global-state";

describe("I-08 附件失败分类", () => {
  it("decode-failed 归类为 decode 且保留服务层代码与文案", () => {
    const error = new AttachmentServiceError("HEIC 读不出来", "decode-failed");
    expect(classifyAttachmentError(error)).toEqual({
      kind: "decode",
      code: "decode-failed",
      message: "HEIC 读不出来",
    });
  });

  it("quota-exceeded 归类为 quota", () => {
    const error = new AttachmentServiceError("空间不足", "quota-exceeded");
    expect(classifyAttachmentError(error).kind).toBe("quota");
  });

  it("其他服务错误码与未知异常归入 other，保留原信息", () => {
    expect(
      classifyAttachmentError(
        new AttachmentServiceError("图片过大", "too-large"),
      ),
    ).toEqual({ kind: "other", code: "too-large", message: "图片过大" });
    expect(classifyAttachmentError(new Error("磁盘异常"))).toEqual({
      kind: "other",
      code: "unknown",
      message: "磁盘异常",
    });
  });

  it("非 Error 抛出值使用情感化兜底文案", () => {
    const failure = classifyAttachmentError("boom");
    expect(failure.kind).toBe("other");
    expect(failure.message).toContain("再试一次");
  });
});

describe("I-08 屏 40 / 41 / 9 / 47 文案与变体", () => {
  it("屏 40 弹窗含 HEIC 与两条恢复路径", () => {
    const copy = FAILURE_DIALOG_COPY.decode;
    expect(copy.icon).toBe("📱");
    expect(copy.title).toBe("这张照片暂时读不了");
    expect(copy.lines.join("")).toContain("HEIC");
    expect(copy.cancelLabel).toBe("放弃这张");
    expect(copy.confirmLabel).toBe("重新选择");
    expect(copy.confirmAction).toBe("retry");
  });

  it("屏 41 弹窗明确文字已保存，并引导去备份", () => {
    const copy = FAILURE_DIALOG_COPY.quota;
    expect(copy.title).toBe("图片暂时存不下了");
    expect(copy.lines.join("")).toContain("文字记录已经保存成功");
    expect(copy.lines.join("")).not.toContain("仍可照常保存");
    expect(copy.cancelLabel).toBe("稍后再传");
    expect(copy.confirmLabel).toContain("去备份");
    expect(copy.confirmAction).toBe("backup");
  });

  it("屏 9 空状态文案含温暖引导与新增入口", () => {
    expect(EMPTY_PAGE_COPY.title).toContain("空空");
    expect(EMPTY_PAGE_COPY.description).toContain("\n");
    expect(EMPTY_PAGE_COPY.actionLabel).toContain("记第一条");
  });

  it("屏 47 两种 toast 变体 class 互斥", () => {
    expect(toastClassName("info")).toBe("delight-toast");
    expect(toastClassName("success")).toBe("delight-toast is-success");
  });
});

describe("I-08 GAP-03 术语常量", () => {
  it("Tab 短名严格五项且与 §16.2 一致", () => {
    expect([...TAB_SHORT_NAMES]).toEqual(["总览", "档案", "事件", "年度", "我的"]);
  });

  it("禁用词表覆盖旧产品名与旧 Tab 名", () => {
    expect(FORBIDDEN_GLOSSARY_TERMS).toEqual(
      expect.arrayContaining([
        "单一事实来源",
        "时迹 · LifeTrace",
        "关键事件 Cadence",
        "年度考核 KPI & Report",
      ]),
    );
  });
});
