import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { db } from "./db/database";
import { createRepositories } from "./db/repositories";
import { formatLocalDate } from "./utils/date";

afterEach(async () => {
  db.close();
  await db.delete();
});

describe("Phase 0 application shell", () => {
  it("renders the five primary navigation tabs", () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("navigation", { name: "主导航" }),
    ).toBeInTheDocument();
    const navigation = screen.getByRole("navigation", { name: "主导航" });
    expect(
      within(navigation).getByRole("link", { name: "总览" }),
    ).toBeInTheDocument();
    expect(
      within(navigation).getByRole("link", { name: "档案" }),
    ).toBeInTheDocument();
    expect(
      within(navigation).getByRole("link", { name: "事件" }),
    ).toBeInTheDocument();
    expect(
      within(navigation).getByRole("link", { name: "年度" }),
    ).toBeInTheDocument();
    expect(
      within(navigation).getByRole("link", { name: "我的" }),
    ).toBeInTheDocument();
  });

  it("uses the centralized profile emoji label", () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("navigation", { name: "主导航" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "我的" })).toHaveAttribute(
      "href",
      "/profile",
    );
  });

  it("shows a recent local knowledge record on the dashboard", async () => {
    await db.open();
    const repositories = createRepositories(db);
    await repositories.knowledgeRecords.create({
      title: "近期学习记录",
      studyDate: formatLocalDate(),
      status: "in-progress",
      tagIds: [],
      attachmentIds: [],
    });

    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );

    const recentRecord = await screen.findByText("近期学习记录");
    expect(recentRecord.closest("article")).toHaveTextContent(
      "今天 · 专业知识",
    );
  });

  it("opens the archive overlays and profile domain settings", async () => {
    await db.open();
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/archive"]}>
        <App />
      </MemoryRouter>,
    );

    await user.click(
      await screen.findByRole("button", { name: "影音与阅读" }),
    );
    expect(
      await screen.findByRole("button", { name: "新增作品" }),
    ).toBeInTheDocument();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: "新增作品" }));
    await user.type(
      screen.getByRole("textbox", { name: "作品名称" }),
      "UI progress series",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "类型" }),
      "series",
    );
    await user.click(screen.getByRole("button", { name: "保存" }));
    await user.click(await screen.findByRole("button", { name: "＋ 记一次" }));
    await user.type(screen.getByRole("textbox", { name: "进度" }), "100%");
    await user.click(screen.getByRole("button", { name: "保存" }));
    expect(confirm).toHaveBeenCalledWith(
      "进度已达 100%，要将状态标记为已完成吗？",
    );
    expect(
      await screen.findByText("已完成", { selector: ".status-chip" }),
    ).toBeInTheDocument();
    confirm.mockRestore();

    await user.click(screen.getByRole("button", { name: "返回档案" }));
    await user.click(screen.getByRole("button", { name: "专业知识" }));
    expect(screen.getByRole("link", { name: "我的设置" })).toHaveAttribute(
      "href",
      "/profile",
    );
    await user.click(screen.getByRole("button", { name: "返回档案" }));
    await user.click(screen.getByRole("button", { name: "旅行足迹" }));
    expect(
      screen.getByText("管理可复用的城市、景点和同行人"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "我的" }));
    expect(
      await screen.findByRole("region", { name: "个人记录概览" }),
    ).toBeInTheDocument();
    await user.click(screen.getByText("领域词表"));
    expect(
      await screen.findByText(
        "管理学习档案中可选的领域词表。系统默认领域不可删除。",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "数据管理" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "系统配置" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /提醒偏好/ }),
    ).toHaveAttribute("href", "/cadence");
    expect(screen.getByText("数据备份").closest("details")).not.toHaveAttribute(
      "open",
    );
    await user.click(screen.getByText("数据备份"));
    expect(
      screen.getByRole("button", { name: "立即完整备份（ZIP）" }),
    ).toBeInTheDocument();
    await user.click(screen.getByText("数据恢复"));
    expect(
      screen.getByRole("button", { name: "选择 ZIP 恢复" }),
    ).toBeInTheDocument();
  });

  it("creates an independent event and an annual goal through the Phase 3 pages", async () => {
    await db.open();
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/cadence"]}>
        <App />
      </MemoryRouter>,
    );

    await user.click(
      await screen.findByRole("button", { name: "新建独立事件" }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "事件名称" }),
      "年度体检",
    );
    await user.click(screen.getByRole("button", { name: /保存事件/ }));
    await user.click(await screen.findByRole("button", { name: "年度体检" }));
    await user.click(await screen.findByRole("button", { name: "＋ 补记" }));
    await user.click(screen.getByRole("button", { name: "保存" }));
    expect(await screen.findByText("发生记录已记下。")).toBeInTheDocument();

    // I-04 G2：详情底部「今天完成」→ 屏 10 庆祝层（组件内状态，2.6s 或点 CTA 收起）
    const saveButton = await screen.findByRole("button", {
      name: /今天完成/,
    });
    // 补记提交后的 reload 仍在进行，等按钮从 disabled 恢复再点
    await waitFor(() => expect(saveButton).toBeEnabled());
    await user.click(saveButton);
    expect(await screen.findByText("完成啦！🎉")).toBeInTheDocument();
    expect(screen.getByText("共完成")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "太棒啦 ✨" }));
    expect(screen.queryByText("完成啦！🎉")).not.toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "年度" }));
    await user.click(await screen.findByRole("button", { name: "新增目标" }));
    await user.type(
      screen.getByRole("textbox", { name: "目标名称" }),
      "看完十部电影",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "进度来源" }),
      "manual",
    );
    await user.clear(screen.getByRole("spinbutton", { name: "目标值" }));
    await user.type(screen.getByRole("spinbutton", { name: "目标值" }), "10");
    await user.click(screen.getByRole("button", { name: "保存目标" }));
    expect(
      await screen.findByRole("heading", { name: "看完十部电影" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("progressbar")).toHaveLength(2);

    await user.click(screen.getByRole("link", { name: "总览" }));
    expect(
      await screen.findByText(/已经一段时间没有备份啦/),
    ).toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: "今天完成" }));
    expect(
      await screen.findByText("记好啦 ✨！这一刻已经被好好收藏～"),
    ).toBeInTheDocument();
    // 补记 1 次 + 详情「今天完成」1 次 + 总览「今天完成」1 次 = 3
    expect(await db.eventOccurrences.count()).toBe(3);
  });
});
