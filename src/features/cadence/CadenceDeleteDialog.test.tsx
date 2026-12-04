import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CadenceDeleteDialog } from "./CadenceDeleteDialog";

describe("CadenceDeleteDialog：屏 21 删除确认（I-04 G4）", () => {
  it("渲染 ⚠️ / 标题 / 说明 / 再想想 + 确认删除，use alertdialog", () => {
    render(
      <CadenceDeleteDialog
        title="确定删除「洗车」吗？"
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      >
        将一并删除该事件的 12 次历史记录。
      </CadenceDeleteDialog>,
    );
    expect(screen.getByRole("alertdialog")).toHaveAttribute(
      "aria-label",
      "确定删除「洗车」吗？",
    );
    expect(screen.getByText("⚠️")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "确定删除「洗车」吗？" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("将一并删除该事件的 12 次历史记录。"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "再想想" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "确认删除" })).toBeInTheDocument();
  });

  it("再想想只取消，确认删除只提交，两者互斥", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    const { rerender } = render(
      <CadenceDeleteDialog title="删除这条发生记录？" onCancel={onCancel} onConfirm={onConfirm}>
        删除后 30 天内仍保留在本地，之后将彻底清除。
      </CadenceDeleteDialog>,
    );
    await user.click(screen.getByRole("button", { name: "再想想" }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();

    onCancel.mockClear();
    rerender(
      <CadenceDeleteDialog title="删除这条发生记录？" onCancel={onCancel} onConfirm={onConfirm}>
        删除后 30 天内仍保留在本地，之后将彻底清除。
      </CadenceDeleteDialog>,
    );
    await user.click(screen.getByRole("button", { name: "确认删除" }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("busy 时确认删除禁用，避免重复提交", () => {
    render(
      <CadenceDeleteDialog title="确定删除「洗车」吗？" busy onCancel={vi.fn()} onConfirm={vi.fn()}>
        说明
      </CadenceDeleteDialog>,
    );
    expect(screen.getByRole("button", { name: "删除中…" })).toBeDisabled();
  });
});
