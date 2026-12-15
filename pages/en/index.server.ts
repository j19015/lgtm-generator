import { defineHead } from "void";
import { galleryHead } from "../index.server";

// 読み込みは日本語のページと同じ
export { loader } from "../index.server";

export const head = defineHead((c) => galleryHead(c, "en"));
