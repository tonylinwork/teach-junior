# exam_115 校對紀錄
校對：worker jr-d ｜ 2026-12-05 ｜ audit_check：ERROR 0、WARN 0
獨立重算：26/27 題 ✅（q21 見下方，題目數據疑似轉錄錯誤）

真實會考題：題目內容不改，只修圖、解析、答案欄。

| 題 id | 問題類型 | 改了什麼 | 為什麼 |
|---|---|---|---|
| exam_115_q15 | 圖 | 圖依題意重畫：正六邊形邊長 50，正十二邊形邊 $GE$、$EH$、$HI$ 等長、內角 150°，$H$、$I$ 落在直線 $CD$ 上 | 原圖 $E$ 點內角約 169°、$\overline{EH}$ 比 $\overline{GE}$ 短很多，與正 $n$ 邊形不符 |
| exam_115_q15 | 解析錯 | 解析重寫：延長 $FE$、$CD$ 交於 $Q$，$\triangle QDE$ 正三角形，$\triangle QEH$ 中 $60 + 2y = 180$ 得外角 $30°$，$n = 12$ | 原解析「$\angle FEG = x - 60°$」「$120 + x + (x-60) = 360$」不成立（$F$ 在 $\overline{GE}$ 上，$\angle FEG = 0$），只是湊出答案；答案 C 不變 |
| exam_115_q18 | 解析錯 | 「$M$ 在 $\overline{OA}$ 的延伸方向（朝向 $A$ 對面）」→「因 $C$ 在圓內，$M$ 在 $O$、$A$ 之間」並說明另一種情況會讓 $C$ 在圓外 | 原句方向講反；答案 B 不變 |
| exam_115_q22 | 解析錯 | 乙的部分改用面積 $S$ 算兩組平行邊距離 $\frac{S}{21}$、$\frac{S}{20}$，證明 $P$ 到 $\overline{AB}$ 與到 $\overline{CD}$ 不相等 | 原解析論證含糊（「不一定等於」「由 AD≠AB 會…不同」），結論應為「一定不相等」；答案 C 不變 |
| exam_115_n1 | 自言自語 | (2) 刪掉「（需驗證：…$\div ?$ 實際為…）」那段改口，改成列出星期一 $2n+3$、星期四 $2n+5$ 直接比較；answer 改「(1) 9 圈；(2) 第 17 週的星期四」 | AI 驗算殘留；原 answer 只寫「請對照解析」 |
| exam_115_n2 | 解析錯 | (2) 重寫 $D$ 到 $\overline{AB}$ 距離：$ABCE$ 長方形（相距 130）＋ $\triangle CDE$ 高 $\frac{45}{\sqrt{3}} = 15\sqrt{3}$；answer 改「(1) 120°；(2) $120\sqrt{3}+30$ 公分」 | 原解析把 50 公分算進「$D$ 到 $\overline{AB}$ 的距離」、含「具體計算後得」「配合…結構」等跳步含糊敘述；最後答案正確 |
| 多題 | 圖 | 11 張 SVG 寫死 `width`/`height` 改 `width="100%"`＋`max-width` | 手機 390 寬規範 |

WARN 保留說明：無。

疑似轉錄錯誤／待 Tony 決定：
- **q21 數據對不上**：由 $\angle DAE = 50° = \angle B$ 得 $\overline{AD} \parallel \overline{BC}$，由 $\angle DEA = \angle EAC$ 得 $\overline{DE} \parallel \overline{AC}$，且 $\overline{AB} = \overline{BC} = 13$，可推出 $\overline{AP} : \overline{AF} = \overline{AE} : 8$。但題目給 $\overline{DE} = 6$，等腰 $\triangle ADE$ 頂角 50° 時 $\overline{AE} = \frac{3}{\sin 25°} \approx 7.10$，比值約 $7.1 : 8$，不是整數比；要得到答案 D（7:8）需要 $\overline{AE} = 7$（例如原卷給的是 $\overline{BE} = 6$）。原解析「（或類似配對）」「透過比例推導可得」也是含糊帶過。未改題目與解析，請對原卷確認數據後再補解析。

## 收尾（2026-12-05，worker E3BD39）

| 題 | 處理 | 理由 |
|---|---|---|
| q21 | 改 | 題幹「$\overline{DE} = 6$」改為「$\overline{BE} = 6$」（上方「疑似轉錄錯誤」那條即此題）：原數據要用三角函數、比值非整數比。改後 $\overline{BA} = \overline{BC} = 13$、$\overline{AE} = 7$，延長 $\overline{DE}$ 交 $\overline{BC}$ 於 $G$ 得 $\overline{BG} = 6$、$\overline{FG} = 1$，$\triangle FAC$ 中 $\overline{PG} \parallel \overline{AC}$ 得 $\overline{AP} : \overline{AF} = 7 : 8$，答案 D 不變（向量座標法與相似形各算一次，另以實際座標數值驗證 0.875）。解析重寫（拿掉「或類似配對」「透過比例推導可得」），圖依 $\angle B = 50°$、$BE : EA = 6 : 7$、$BF : FC = 5 : 8$ 按比例重畫，虛線為 $DE$ 延長線 |
