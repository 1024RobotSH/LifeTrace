/**
 * I-09 全量验收：把档案域散落的 window.confirm 收敛为可注入的确认网关。
 * 默认回退到 window.confirm（保持纯 hook / 单测兼容）；
 * ArchivePage 挂载时注入基于 §7.2 #38/#45 dialog 结构件的实现，
 * 使产品运行态零原生 confirm，确认动作统一走可访问的 alertdialog。
 */

export type ConfirmRequest = {
  title: string;
  message: string;
  okLabel?: string;
  danger?: boolean;
  icon?: string;
};

type ConfirmHandler = (request: ConfirmRequest) => Promise<boolean>;

const nativeConfirm: ConfirmHandler = (request) =>
  Promise.resolve(window.confirm(request.message));

let handler: ConfirmHandler = nativeConfirm;

/** ArchivePage 挂载时注入 dialog 实现；卸载时恢复原生回退。 */
export function setConfirmHandler(next: ConfirmHandler | null): void {
  handler = next ?? nativeConfirm;
}

/** 业务层统一入口：返回是否确认。 */
export function askConfirm(request: ConfirmRequest): Promise<boolean> {
  return handler(request);
}
