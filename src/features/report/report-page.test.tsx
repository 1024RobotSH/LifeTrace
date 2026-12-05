import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { db } from "../../db/database";
import ReportPage from "./ReportPage";
import { createReportService } from "./report-service";

/** I-05 报告域行为守卫：屏 5 → 25 / 26 / 27 / 28 四路径闭环 */

beforeEach(() => {
  window.history.replaceState(null, "", "/");
});

afterEach(async () => {
  Reflect.deleteProperty(navigator, "clipboard");
  db.close();
  await db.delete();
});

describe("I-05 · 屏 5 / 25 / 26 / 27 / 28 行为闭环", () => {
  it("屏 5：统计栅格 + 六字段总结卡 + 生成报告入口", async () => {
    await db.open();
    render(
      <MemoryRouter>
        <ReportPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("heading", { name: "年度报告" })).toBeInTheDocument();
    expect((await screen.findAllByText("阅读与专业知识")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("娱乐作品").length).toBeGreaterThan(0);
    expect(screen.getAllByText("旅行足迹").length).toBeGreaterThan(0);
    expect(screen.getAllByText("读完书籍 0 本").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("img", { name: /专业知识来源分布/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("img", { name: /娱乐作品类型分布/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("img", { name: /旅行足迹分布/ }).length).toBeGreaterThan(0);
    expect(screen.queryByText("累计学习时长")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /今年最|今年最大|今年的遗憾|最难忘|对家人|下一年的期待/ })).toHaveLength(6);
    expect(screen.getByRole("button", { name: /生成年度报告/ })).toBeInTheDocument();
  });

  it("屏 25：编辑总结保存后卡片显示正文，关闭回屏 5", async () => {
    await db.open();
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ReportPage />
      </MemoryRouter>,
    );
    await screen.findByRole("button", { name: /生成年度报告/ });

    await user.click(
      screen.getByRole("button", { name: /今年最值得骄傲的事情/ }),
    );
    const form = await screen.findByRole("dialog", { name: "编辑年度总结" });
    expect(form.querySelectorAll("textarea")).toHaveLength(6);
    expect(screen.getByText(/第一阶段不接 AI/)).toBeInTheDocument();
    await user.type(
      screen.getByRole("textbox", { name: /今年最值得骄傲的事情/ }),
      "完成了机器人课程",
    );
    await user.click(screen.getByRole("button", { name: "保存总结" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "编辑年度总结" })).not.toBeInTheDocument(),
    );
    expect(screen.getAllByText("完成了机器人课程").length).toBeGreaterThan(0);
  });

  it("屏 26 → 28：预览与复制/MD/打印三路径均可达", async () => {
    await db.open();
    const user = userEvent.setup();
    const writeText = vi.fn((text: string) =>
      Promise.resolve(text).then(() => undefined),
    );
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(
      <MemoryRouter>
        <ReportPage />
      </MemoryRouter>,
    );
    await user.click(await screen.findByRole("button", { name: /生成年度报告/ }));

    const preview = await screen.findByRole("dialog", { name: "报告预览" });
    expect(preview.querySelector(".paper-preview")).not.toBeNull();
    expect(screen.getByRole("button", { name: /保存为快照/ })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "导出" }));
    const exportView = await screen.findByRole("dialog", { name: "导出报告" });
    expect(exportView.querySelectorAll(".lrow")).toHaveLength(3);
    for (const label of ["复制全文", "导出 Markdown 文件", "打印 / 存为 PDF"]) {
      expect(screen.getByRole("button", { name: new RegExp(label) })).toBeInTheDocument();
    }
    await user.click(screen.getByRole("button", { name: /复制全文/ }));
    await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
    const copied = writeText.mock.calls[0]?.[0] as string;
    expect(copied).toContain(`# ${new Date().getFullYear()} 年度生活报告`);
    expect(copied).toContain("\n## 🎬 娱乐");
    expect(await screen.findByText("已复制 Markdown 到剪贴板。")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "返回报告预览" }));
    expect(screen.getByRole("dialog", { name: "报告预览" })).toBeInTheDocument();
  });

  it("历史快照可从报告主页再次进入，无需重新保存", async () => {
    await db.open();
    const service = createReportService(db);
    const year = new Date().getFullYear();
    await service.createSnapshot(year);
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ReportPage />
      </MemoryRouter>,
    );

    await user.click(
      await screen.findByRole("button", { name: "历史快照" }),
    );
    const snapshots = await screen.findByRole("dialog", { name: "历史快照" });
    expect(snapshots.querySelectorAll(".snapshot-row")).toHaveLength(1);
    expect(screen.queryByText("快照保存好啦！")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "查看" }));
    expect(
      await screen.findByRole("dialog", { name: "只读快照" }),
    ).toBeInTheDocument();
  });

  it("屏 27：保存快照给成功反馈，查看/删除确认闭环", async () => {
    await db.open();
    const service = createReportService(db);
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ReportPage />
      </MemoryRouter>,
    );
    await user.click(await screen.findByRole("button", { name: /生成年度报告/ }));
    await user.click(await screen.findByRole("button", { name: /保存为快照/ }));

    const snapshots = await screen.findByRole("dialog", { name: "历史快照" });
    expect(screen.getByText("快照保存好啦！")).toBeInTheDocument();
    expect(screen.getByText(/共 1 份/)).toBeInTheDocument();
    expect(snapshots.querySelectorAll(".snapshot-row")).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "查看" }));
    expect(await screen.findByRole("dialog", { name: "只读快照" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "返回历史快照" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "只读快照" })).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "删除" }));
    await screen.findByRole("alertdialog");
    await user.click(screen.getByRole("button", { name: "再想想" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(await service.listSnapshots(new Date().getFullYear())).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "删除" }));
    await user.click(await screen.findByRole("button", { name: "确认删除" }));
    await waitFor(async () => {
      expect(await service.listSnapshots(new Date().getFullYear())).toHaveLength(0);
    });
    expect(await screen.findByText(/这一年还没有快照/)).toBeInTheDocument();
  });
});
