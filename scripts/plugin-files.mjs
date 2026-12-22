import os from "node:os";
import path from "node:path";

/** 插件发布时必须一起安装的文件清单（电脑端安装与手机端推送共用，避免两边清单走偏） */
export const PLUGIN_FILES = [
  "manifest.json",
  "styles.css",
  "pdf.worker.min.js",
  "zhiku-ocr-mac",
  "main.js",
];

/** 可执行权限文件 */
export const EXECUTABLE_FILES = ["zhiku-ocr-mac"];

/** 回滚备份目录：放在本地磁盘，不放进 iCloud 库，避免把备份文件也同步给三端 */
export const ROLLBACK_ROOT = path.join(os.homedir(), "Documents/日月同辉-备份/rollback");
