# 未识别 / 未入库的配方清单

共 0 处材料没认出来（对应 0 个产物），另有 0 个产物完全没有配方。

## 怎么补

1. 对着 `tools/out/unresolved/` 里的图标切片，认出是什么材料
2. 如果模板库里没有这个贴图：把切片改名成 `<编号>_<材料名>.png` 放进 `data/templates/materials/`
3. 重跑：`parse_recipes.py` → `finalize_recipes.py --apply --replace` → `build.py`
4. 或者直接在 `data/recipes.csv` 里手写：`产物,材料,数量,高,手填`