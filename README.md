# BayStay 灣宿指南

大灣區與亞洲熱門度假村／酒店精選目錄，純靜態部署於 GitHub Pages。

- **Live:** https://elvisvans.github.io/baystay/
- **Published listings:** 165（完整含草稿主檔位於 `source/listings.source.json`）

## 本地開發與建置

```bash
# 從 source/listings.source.json 產生精簡發佈版 data/listings.json、sitemap.xml 與 robots.txt
python scripts/build.py

# 執行資料與頁面完整性驗證（連結、圖片格式、城市鍵、SEO、禁用佔位字）
python scripts/validate.py

# 本機靜態預覽
python -m http.server 8080
```
