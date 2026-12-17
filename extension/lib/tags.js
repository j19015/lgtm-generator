// 写真のタグ（サイトの src/tags.ts と同じ決まった語）。おまかせをタグで絞るのに使う（?tag=cat）。
// 名前は _locales の tag_<key>（- は _ にする）。サイトにタグを足したら、ここと _locales にも足す
import { t } from "./i18n.js";

export const TAGS = ["cat", "dog", "cute", "bird", "animal", "sea-life", "plant", "mushroom", "landscape", "sky", "food", "vehicle", "city"];

export function isTag(v) {
  return typeof v === "string" && TAGS.includes(v);
}

export function tagLabel(tag) {
  return t(`tag_${tag.replace(/-/g, "_")}`);
}

// <select> の中身。先頭は「すべて」（value は空）
export function fillTagSelect(select, current) {
  const all = Object.assign(document.createElement("option"), { value: "", textContent: t("tagAll") });
  select.replaceChildren(all, ...TAGS.map((tag) => Object.assign(document.createElement("option"), { value: tag, textContent: tagLabel(tag) })));
  select.value = isTag(current) ? current : "";
}
