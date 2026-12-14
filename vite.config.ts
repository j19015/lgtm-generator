import { defineConfig } from "vite";
import { voidPlugin } from "void";
import { voidReact } from "@void/react/plugin";

export default defineConfig({
  plugins: [
    voidPlugin(),
    // viewTransitions: ページを移るときに、ちらつかせず短く溶け合わせる（pages/transitions.css）
    voidReact({ react: { compiler: true }, viewTransitions: true }),
  ],
});
