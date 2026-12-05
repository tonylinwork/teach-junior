# g1b_ch4_1 校對紀錄
校對：worker jr-b ｜ 2026-12-05 ｜ audit_check：ERROR 0、WARN 0
獨立重算：19/19 題 ✅

| 題 id | 問題類型 | 改了什麼 | 為什麼 |
|---|---|---|---|
| g1b_ch4_1_q12 | LaTeX/渲染 | 解析 `$A<B$`、`$|A|<|B|$` 的 `<` 改 `&lt;` | `<B` 會被瀏覽器當成 HTML 標籤吃掉（基線 ERROR） |
| g1b_ch4_1_q17 | LaTeX/渲染 | 解析 `$A<B$`、`$A-B<0$` 的 `<` 改 `&lt;` | 同上（基線 ERROR） |

WARN 保留說明：無
疑似超綱／待 Tony 決定：無
備註：本章 content 用 `\( \)` 當行內公式分隔，MathRenderer 有支援，未改。
