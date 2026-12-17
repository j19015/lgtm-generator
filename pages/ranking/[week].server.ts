import { defineHead } from "void";
import { type Props, rankingHead } from "./index.server";

// 週を指したランキング（/ranking/2026-12-14）。読み込みは /ranking と同じ
export { loader } from "./index.server";

export const head = defineHead<Props>((c, props) => rankingHead(c, props, "ja"));
