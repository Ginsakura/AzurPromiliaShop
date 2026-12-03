# 后续调整（2026-12-04 同日）

本变更当初把「涨价终点」实现为 `data/items.csv` 的 `rise_stop` 列。落地后发现 `tools/apply_live.py`
用固定列清单（`ITEM_FIELDS`）重写该 CSV，新增列会在下一次并表时被静默抹掉，机制会无声失效。

因此改为在引擎内硬编码：`assets/engine.js` 顶部的 `RISE_STOP_ITEMS = ['木炭']`。

- `data/items.csv` 已撤掉该列，`build.py` / `serve.py` 的透传一并回退，`shop-data.json` / `shop.db` 已重建；
- `openspec/specs/daily-rise/spec.md` 的对应需求已改成「引擎内清单」的表述；
- 行为不变：明日（木材）标涨 49 行、今日（矿物）110 行，`node tools/test_engine.js` 49 通过 0 失败。

本文只记录事实与原因，不改动本目录内的历史产物。
