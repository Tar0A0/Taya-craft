# 美術原始檔

網站上的房間、模組、人物、圖示和 logo 都由這裡的 Python 腳本建模，用 Blender 的 Cycles 算圖。只有要改美術時才需要執行；網站本身不需要。

```bash
pip install bpy pillow
python bake.py starter OUT        # 另外兩個階段：family、senior
python pack.py OUT ../js/world    # 三個階段都烘焙完再執行
FONT=LilitaOne-Regular.ttf python props.py RENDERS
python stills.py RENDERS
python export.py RENDERS ../assets/game
```

| 檔案 | 內容 |
|---|---|
| `kit.py` | 建模工具、植物、書、人物、貓 |
| `rooms.py` | 三個人生階段的房間與模組 |
| `scene.py` | 燈光、鏡頭、算圖設定 |
| `bake.py` / `pack.py` | 把光影烘焙成貼圖，打包給 `js/world.js` |
| `props.py` / `stills.py` / `export.py` | 圖示與 logo、房間靜態圖、轉成 WebP |

logo 與英文標題使用 Lilita One 字型（SIL Open Font License，Google Fonts）。
