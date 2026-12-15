import { defineHead } from "void";
import { type Props, detailHead } from "../../p/[id].server";

// 読み込みは日本語のページと同じ
export { loader } from "../../p/[id].server";

export const head = defineHead<Props>((c, props) => detailHead(c, props, "en"));
