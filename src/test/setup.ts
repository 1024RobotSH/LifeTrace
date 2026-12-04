import * as matchers from "@testing-library/jest-dom/matchers";
import "fake-indexeddb/auto";
import { cleanup } from "@testing-library/react";

// 直接扩展 Vitest 注入的全局 expect，避免 setup 与用例各自加载 vitest 模块实例。
expect.extend(matchers);

afterEach(() => {
  cleanup();
});
