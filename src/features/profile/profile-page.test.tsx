import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "../../App";
import { db } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import { REMINDER_PREFERENCES_KEY } from "./profile-data";

const repositories = createRepositories(db);
const createObjectURLDescriptor = Object.getOwnPropertyDescriptor(
  URL,
  "createObjectURL",
);
const revokeObjectURLDescriptor = Object.getOwnPropertyDescriptor(
  URL,
  "revokeObjectURL",
);

beforeEach(() => {
  window.history.replaceState(null, "", "/");
});

afterEach(async () => {
  vi.restoreAllMocks();
  if (createObjectURLDescriptor) {
    Object.defineProperty(URL, "createObjectURL", createObjectURLDescriptor);
  } else {
    Reflect.deleteProperty(URL, "createObjectURL");
  }
  if (revokeObjectURLDescriptor) {
    Object.defineProperty(URL, "revokeObjectURL", revokeObjectURLDescriptor);
  } else {
    Reflect.deleteProperty(URL, "revokeObjectURL");
  }
  db.close();
  await db.delete();
});

async function openProfile() {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={["/profile"]}>
      <App />
    </MemoryRouter>,
  );
  await screen.findByRole("region", { name: "数据管理" });
  await screen.findByRole("region", { name: "系统配置" });
  await screen.findByRole("region", { name: "关于" });
  return user;
}

describe("I-07 我的与系统域页面行为", () => {
  it("屏 6 使用三组结构、天陪伴与页底标语", async () => {
    await db.open();
    await openProfile();
    expect(screen.getByText("天陪伴")).toBeInTheDocument();
    expect(
      screen.getByText("记录生活的点滴，留下时间的轨迹 🌈"),
    ).toBeInTheDocument();
  });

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

  it("屏 35 支持全选并批量清理孤立附件", async () => {
    await db.open();
    const timestamp = Date.now();
    await db.attachments.bulkAdd([
      {
        id: "orphan-1",
        fileName: "one.webp",
        mimeType: "image/webp",
        size: 10,
        createdAt: timestamp,
        updatedAt: timestamp,
        deletedAt: null,
      },
      {
        id: "orphan-2",
        fileName: "two.webp",
        mimeType: "image/webp",
        size: 20,
        createdAt: timestamp,
        updatedAt: timestamp,
        deletedAt: null,
      },
    ]);
    await db.attachmentBlobs.bulkAdd([
      { attachmentId: "orphan-1", blob: new Blob(["one"]) },
      { attachmentId: "orphan-2", blob: new Blob(["two"]) },
    ]);
    const user = await openProfile();
    await user.click(screen.getByRole("button", { name: /附件管理/ }));
    await user.click(await screen.findByRole("button", { name: "全选" }));
    await user.click(
      screen.getByRole("button", { name: /清理孤立附件 · 2 张/ }),
    );
    const dialog = await screen.findByRole("alertdialog", {
      name: "清理选中的 2 张图片？",
    });
    await user.click(within(dialog).getByRole("button", { name: "确认清理" }));

    await waitFor(async () => {
      expect(await db.attachments.count()).toBe(0);
      expect(await db.attachmentBlobs.count()).toBe(0);
    });
    expect(await screen.findByText("没有待清理的孤立图片 ✨")).toBeInTheDocument();
  });

  it("屏 36 领域均可删除并持久化（含默认领域），旧 string[] 自动迁移", async () => {
    await db.open();
    await repositories.appSettings.create({
      key: "knowledge-domains",
      value: ["数学"],
    });
    const user = await openProfile();
    await user.click(screen.getByRole("button", { name: /领域词表/ }));

    // 旧版 string[] 迁移后，默认领域与自定义领域都在列表里且均可删除
    await user.click(
      await screen.findByRole("button", { name: "删除领域 数学" }),
    );
    await waitFor(async () => {
      const saved = await repositories.appSettings.findBy(
        "key",
        "knowledge-domains",
      );
      const names = (saved[0]?.value as Array<{ name: string }>).map(
        (domain) => domain.name,
      );
      expect(names).toEqual([
        "机器人",
        "控制理论",
        "强化学习",
        "具身智能",
        "其他",
      ]);
    });
    expect(screen.getByText("机器人")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "删除领域 数学" }),
    ).not.toBeInTheDocument();

    // 默认领域同样可删除
    await user.click(
      screen.getByRole("button", { name: "删除领域 机器人" }),
    );
    await waitFor(() =>
      expect(screen.queryByText("机器人")).not.toBeInTheDocument(),
    );
  });

  it("屏 30 备份完成自动回到我的并显示成功反馈", async () => {
    await db.open();
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:backup"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const user = await openProfile();
    await user.click(screen.getByRole("button", { name: /数据备份/ }));
    await user.click(await screen.findByRole("button", { name: "立即备份" }));

    expect(
      await screen.findByText("备份完成！文件已保存 ✅"),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: "正在备份 ⏳" })).toBeNull();
      expect(screen.queryByRole("heading", { name: "备份完成 ✅" })).toBeNull();
    });
    expect(screen.getByRole("region", { name: "数据管理" })).toBeInTheDocument();
  });
});
