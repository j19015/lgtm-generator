import { defineHead } from "void";
import { type Props, rankingHead } from "../../ranking/index.server";

// 読み込みは日本語のページと同じ
export { loader } from "../../ranking/index.server";

export const head = defineHead<Props>((c, props) => rankingHead(c, props, "en"));
