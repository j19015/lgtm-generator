import { defineHead } from "void";
import { type Props, tagHead } from "../../index.server";

// 読み込みは日本語のページと同じ
export { loader } from "../../index.server";

export const head = defineHead<Props>((c, props) => tagHead(c, props, "en"));
