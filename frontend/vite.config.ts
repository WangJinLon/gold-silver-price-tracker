import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/**
 * Vite 配置：React 页面构建到项目根目录的 site 文件夹，
 * 再由 GitHub Pages 发布。base 用相对路径，仓库名变化也不用改。
 */
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    outDir: "../site",
    emptyOutDir: true,
  },
});
