# Cờ Tỷ Phú Vĩnh Phát – Bản Hugo 3D (Three.js)

Tái hiện trọn vẹn bộ **Cờ Tỷ Phú cổ điển Vĩnh Phát – bản Hugo** (*"Ai mà tài thế • Ai may mắn thế • Tỷ Phú?"*) gắn liền với tuổi thơ thế hệ 8x–9x–2000s tại Việt Nam, dựng hoàn chỉnh trên nền **HTML5 + Three.js** và tối ưu chơi mượt trên **iPhone / điện thoại** cũng như máy tính.

## Trải nghiệm trực tuyến (GitHub Pages)
- **Chơi ngay bản 3D Three.js (Tối ưu iPhone & Desktop):** https://duydia.github.io/co-ty-phu-vinh-phat-3d/
- **Chơi bản 2D & In A4 (28 Bằng Khoán 2 mặt + 9 Tờ Tiền + 32 Thẻ Bài):** https://duydia.github.io/co-ty-phu-vinh-phat-3d/2d.html
- **Cẩm nang & Danh sách chi tiết bộ cờ:** [docs/co_ty_phu_vinh_phat_hugo.md](./docs/co_ty_phu_vinh_phat_hugo.md)

## Điểm nổi bật
- **Không gian bàn chơi 3D (Three.js):** Bàn gỗ tự nhiên, ánh đèn bàn đồng ấm áp đổ bóng mềm, hộp cờ **VP Vĩnh Phát Hugo**, tô nhà nhựa và **khay Ngân Hàng 3D chứa đủ 9 xấp tiền Vĩnh Phát** (`$1, $2, $5, $10, $50, $100, $500, $1000, $2000`).
- **Bàn cờ 40 ô Sài Gòn độ phân giải `2048×2048`:** Đủ 22 tuyến đường (từ Nguyễn Huệ & Lê Lợi `$60` đến Lũy Bán Bích `$350` & Tân Kỳ Tân Quý `$400`), 4 bến xe (Cần Giuộc, Miền Tây, Chợ Lớn, Miền Đông), 2 công ty (Điện Lực, Cấp Nước).
- **Khối 3D tương tác & vật lý:**
  - 2 viên **xúc xắc 3D** chấm 1 & 4 đỏ kiểu Việt Nam tung nảy rơi đúng mặt kết quả.
  - 4 **quân cờ nhựa Hugo 3D** nhảy vòng cung từng ô.
  - **Nhà nhựa mái dốc & Khách sạn 3D** thả nổi trực tiếp lên ô đất khi xây dựng.
  - 2 chồng thẻ **16 Cơ Hội (Đỏ)** & **16 Khí Vận (Vàng)** nguyên văn bản Vĩnh Phát có hiệu ứng bay lá bài.
- **3 chế độ luật chơi:** Luật Tuổi Thơ VN (mua đất là xây nhà được ngay, 3 nhà lên khách sạn), Luật Chuẩn Monopoly, và Ván Cờ Nhanh (chia sẵn 3 Bằng Khoán). Chơi 2–4 người chung máy hoặc đấu Máy AI.
- **Tối ưu màn hình iPhone:** Hỗ trợ Dynamic Island / Home Indicator (`safe-area-inset`), tự động cân khung camera dọc (`aspect < 0.9`), thao tác 1 ngón xoay 360° / 2 ngón thu phóng, dock nút bấm vùng ngón cái chuẩn 44px+ và modal bottom-sheet kiểu iOS.

## Cấu trúc mã nguồn
```text
├── index.html                        # Bản chơi 3D Three.js tự chứa (1 file duy nhất, không cần CDN)
├── 2d.html                           # Bản chơi 2D + chế độ In A4 Bằng Khoán & Tiền giấy
├── src/
│   ├── data.js                       # Dữ liệu 40 ô, 28 Bằng Khoán, 9 mệnh giá tiền, 32 thẻ bài
│   ├── textures.js                   # Texture procedural 2048px bàn cờ, xúc xắc, hộp Hugo, tiền giấy
│   ├── scene3d.js                    # Dựng cảnh Three.js, ánh sáng, khối 3D, OrbitControls, raycasting
│   ├── main.js                       # Logic luật chơi, AI, giao diện HUD & modals
│   ├── audio.js                      # Âm thanh retro Web Audio API (tự mở khóa trên iOS Safari)
│   └── template.html                 # Khung HTML5 + CSS responsive Desktop & iPhone
├── docs/
│   ├── co_ty_phu_vinh_phat_hugo.md   # Cẩm nang đầy đủ thông tin, luật chơi & ảnh chụp bộ cờ
│   └── images/                       # Bộ ảnh chi tiết từng thành phần của bộ cờ cổ điển
├── build.mjs                         # Đóng gói bản 3D tự chứa bằng esbuild-wasm
└── package.json
```

## Tự build lại từ mã nguồn
```bash
npm install
node build.mjs
```
File hoàn chỉnh sẽ được xuất ra tại `dist/co_ty_phu_3d_threejs.html` (và có thể copy sang `index.html`).
