import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import App from "./App";
import { db } from "./db/database";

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
      within(navigation).getByRole("link", { name: "关键事件" }),
    ).toBeInTheDocument();
    expect(
      within(navigation).getByRole("link", { name: "年度考核" }),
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

  it("opens the Phase 2 archive sections and profile domain settings", async () => {
    await db.open();
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/archive"]}>
        <App />
      </MemoryRouter>,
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
    await user.click(await screen.findByRole("button", { name: "记录行为" }));
    await user.type(screen.getByRole("textbox", { name: "进度" }), "100%");
    await user.click(screen.getByRole("button", { name: "保存" }));
    expect(confirm).toHaveBeenCalledWith(
      "进度已达 100%，要将状态标记为已完成吗？",
    );
    expect(
      await screen.findByText("已完成", { selector: ".status-chip" }),
    ).toBeInTheDocument();
    confirm.mockRestore();

    await user.click(screen.getByRole("tab", { name: "知识" }));
    expect(screen.getByRole("link", { name: "我的设置" })).toHaveAttribute(
      "href",
      "/profile",
    );
    await user.click(screen.getByRole("tab", { name: "旅行" }));
    expect(
      screen.getByText("管理可复用的城市、景点和同行人"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "我的" }));
    expect(
      await screen.findByText(
        "管理学习档案中可选的领域词表。系统默认领域不可删除。",
      ),
    ).toBeInTheDocument();
    db.close();
    await db.delete();
  });
});
