import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { DelightToast } from "../../components/delight/DelightToast";
import { EmptyState } from "../../components/delight/EmptyState";
import { AttachmentFailureDialog } from "./AttachmentFailureDialog";
import type { DialogFailure } from "./global-state";

/** I-08 纯状态验收（jsdom）。几何与动效由 .screenshots/i08-after/ 的 CDP 采集负责。 */

const decodeFailure: DialogFailure = {
  kind: "decode",
  code: "decode-failed",
  message: "这张照片暂时读不出来呢 🥲",
};

const quotaFailure: DialogFailure = {
  kind: "quota",
  code: "quota-exceeded",
  message: "可用空间不足，图片暂未保存",
};

describe("屏 40 · HEIC 转换失败提示", () => {
  it("弹窗展示解救路径，点「重新选择」回到选图", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const onCancel = vi.fn();
    render(
      <MemoryRouter>
        <AttachmentFailureDialog
          failure={decodeFailure}
          onCancel={onCancel}
          onRetry={onRetry}
        />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("alertdialog", { name: "这张照片暂时读不了" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/浏览器无法解码 HEIC/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "重新选择" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("点「放弃这张」只关闭弹窗", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(
      <MemoryRouter>
        <AttachmentFailureDialog
          failure={decodeFailure}
          onCancel={onCancel}
          onRetry={vi.fn()}
        />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole("button", { name: "放弃这张" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe("屏 41 · 存储配额不足降级", () => {
  it("说明文字明确文字已存，点「去备份」进入我的页", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/archive"]}>
        <Routes>
          <Route
            path="/archive"
            element={
              <AttachmentFailureDialog
                failure={quotaFailure}
                onCancel={vi.fn()}
                onRetry={vi.fn()}
              />
            }
          />
          <Route path="/profile" element={<p>备份入口探针</p>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/文字记录已经保存成功/)).toBeInTheDocument();
    expect(screen.queryByText(/仍可照常保存/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /去备份/ }));
    expect(await screen.findByText("备份入口探针")).toBeInTheDocument();
  });
});

describe("屏 9 / 47 · 空状态与轻提示", () => {
  it("页面级空态支持多行说明与新增入口", () => {
    render(
      <EmptyState
        page
        title="这里还空空的 🐣"
        description={"写下第一条记录吧！\n每一个痕迹都值得收藏 🌱"}
        actionLabel="＋ 记第一条"
      />,
    );
    const region = screen.getByRole("region", { name: "这里还空空的 🐣" });
    expect(region).toHaveClass("empty-state", "empty-state--page");
    expect(screen.getByText(/写下第一条记录吧/)).toBeInTheDocument();
    expect(screen.getByText(/每一个痕迹都值得收藏/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "＋ 记第一条" }),
    ).toBeInTheDocument();
  });

  it("成功态与普通 toast 使用不同 class", () => {
    const { rerender } = render(<DelightToast message="记好啦 ✨" />);
    expect(screen.getByRole("status")).toHaveClass("delight-toast", "is-success");
    rerender(
      <DelightToast message="正在备份" variant="info" />,
    );
    expect(screen.getByRole("status")).toHaveClass("delight-toast");
    expect(screen.getByRole("status")).not.toHaveClass("is-success");
  });
});
