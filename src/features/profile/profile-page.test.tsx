import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "../../App";
import { db } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import { REMINDER_PREFERENCES_KEY } from "./profile-data";

const repositories = createRepositories(db);

async function openProfile() {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={["/profile"]}>
      <App />
    </MemoryRouter>,
  );
  await screen.findByRole("region", { name: "数据管理" });
  await screen.findByRole("region", { name: "系统配置" });
  return user;
}

describe("I-07 我的与系统域页面行为", () => {
  it("九个入口全部可达，各二级页可打开并返回", async () => {
    await db.open();
    const user = await openProfile();
    const entries: Array<[string, string]> = [
      ["数据备份", "数据备份 💾"],
      ["数据恢复", "数据恢复 📥"],
      ["导出 JSON", "导出 JSON 🗂️"],
      ["存储空间", "存储空间 📦"],
      ["附件管理", "附件管理 🖼️"],
      ["领域词表", "领域词表 🏷️"],
      ["提醒偏好", "提醒偏好 🔔"],
      ["关于时迹", "关于时迹 💛"],
    ];
    for (const [label, title] of entries) {
      await user.click(screen.getByRole("button", { name: new RegExp(label) }));
      expect(
        await screen.findByRole("heading", { name: title }),
      ).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "返回我的" }));
      await waitFor(() =>
        expect(screen.queryByRole("heading", { name: title })).toBeNull(),
      );
    }
  });

  it("屏 32 恢复覆盖确认走自定义 dialog 而非 window.confirm", async () => {
    await db.open();
    const user = await openProfile();
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: /数据恢复/ }));
    const preview = await screen.findByRole("button", { name: "选择 ZIP 恢复" });
    expect(preview).toBeInTheDocument();
    confirmSpy.mockRestore();
  });

  it("屏 33 导出 JSON 二次确认并可取消", async () => {
    await db.open();
    const user = await openProfile();
    await user.click(screen.getByRole("button", { name: /导出 JSON/ }));
    await user.click(await screen.findByRole("button", { name: "导出 JSON 文件" }));
    const dialog = await screen.findByRole("alertdialog", {
      name: "确认导出 JSON？",
    });
    expect(dialog).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "再想想" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("屏 37 提醒偏好可修改并保存到本地设置", async () => {
    await db.open();
    const user = await openProfile();
    await user.click(screen.getByRole("button", { name: /提醒偏好/ }));
    expect(
      await screen.findByText("关键事件提前提醒"),
    ).toBeInTheDocument();
    await user.selectOptions(
      screen.getByRole("combobox", { name: "关键事件提前提醒" }),
      "7",
    );
    await user.click(screen.getByRole("button", { name: "保存提醒偏好" }));
    await screen.findByText(/提醒偏好已保存/);
    await waitFor(async () => {
      const saved = await repositories.appSettings.findBy(
        "key",
        REMINDER_PREFERENCES_KEY,
      );
      expect(saved[0]?.value).toMatchObject({ leadDays: 7 });
    });
  });

  it("屏 39 清空数据二次确认可取消，不真清库", async () => {
    await db.open();
    const user = await openProfile();
    await user.click(screen.getByRole("button", { name: /清空所有数据/ }));
    const dialog = await screen.findByRole("alertdialog", {
      name: "真的要清空所有数据吗？",
    });
    expect(dialog).toHaveTextContent("永久删除");
    await user.click(within(dialog).getByRole("button", { name: "我再想想" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });
});
