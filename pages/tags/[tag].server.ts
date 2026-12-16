import { defineHead } from "void";
import { type Props, tagHead } from "../index.server";

// タグごとのページ（/tags/cat）。読み込みはトップと同じで、パスのタグで絞る（pages/index.server.ts）
export { loader } from "../index.server";

export const head = defineHead<Props>((c, props) => tagHead(c, props, "ja"));
