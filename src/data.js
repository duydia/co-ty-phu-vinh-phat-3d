// Authentic Vĩnh Phát Hugo Monopoly Data (40 Saigon squares, 28 deeds, 9 bills, 32 cards)

export const GROUPS = {
  maroon: { name: 'Đỏ đô (Q.1)', color: '#c41e3a', text: '#ffffff', count: 2, houseCost: 50 },
  grey:   { name: 'Xám', color: '#9ca3af', text: '#111827', count: 3, houseCost: 50 },
  pine:   { name: 'Xanh cổ vịt', color: '#0f5c4e', text: '#ffffff', count: 3, houseCost: 100 },
  green:  { name: 'Xanh lá đậm', color: '#15803d', text: '#ffffff', count: 3, houseCost: 100 },
  orange: { name: 'Cam', color: '#d97706', text: '#ffffff', count: 3, houseCost: 150 },
  yellow: { name: 'Vàng nhạt', color: '#eab308', text: '#111827', count: 3, houseCost: 150 },
  teal:   { name: 'Xanh ngọc', color: '#0e8a94', text: '#ffffff', count: 3, houseCost: 200 },
  navy:   { name: 'Xanh dương đậm', color: '#1d3b8b', text: '#ffffff', count: 2, houseCost: 200 },
  bus:    { name: 'Bến xe (4 ô)', color: '#374151', text: '#ffffff', count: 4, houseCost: 0 },
  util:   { name: 'Công ty (2 ô)', color: '#4b5563', text: '#ffffff', count: 2, houseCost: 0 }
};

export const BOARD = [
  { id: 0,  type: 'go',     name: 'BẮT ĐẦU', sub: 'Lãnh $200' },
  { id: 1,  type: 'prop',   deedNo: '01', name: 'NGUYỄN HUỆ', group: 'maroon', price: 60, mortgage: 30, houseCost: 50, rents: [2, 10, 30, 90, 160, 250] },
  { id: 2,  type: 'chest',  name: 'KHÍ VẬN' },
  { id: 3,  type: 'prop',   deedNo: '02', name: 'LÊ LỢI', group: 'maroon', price: 60, mortgage: 30, houseCost: 50, rents: [4, 20, 60, 180, 320, 450] },
  { id: 4,  type: 'tax',    name: 'THUẾ THU NHẬP', amount: 200, sub: '10% hoặc $200', flexible: true },
  { id: 5,  type: 'bus',    deedNo: '23', name: 'BẾN XE CẦN GIUỘC', group: 'bus', price: 200, mortgage: 100 },
  { id: 6,  type: 'prop',   deedNo: '03', name: 'LƯƠNG ĐỊNH CỦA', group: 'grey', price: 100, mortgage: 50, houseCost: 50, rents: [6, 30, 90, 270, 400, 550] },
  { id: 7,  type: 'chance', name: 'CƠ HỘI' },
  { id: 8,  type: 'prop',   deedNo: '04', name: 'VÕ THỊ SÁU', group: 'grey', price: 100, mortgage: 50, houseCost: 50, rents: [6, 30, 90, 270, 400, 550] },
  { id: 9,  type: 'prop',   deedNo: '05', name: 'HAI BÀ TRƯNG', group: 'grey', price: 120, mortgage: 60, houseCost: 50, rents: [8, 40, 100, 300, 450, 600] },
  { id: 10, type: 'jail',   name: 'Ở TÙ / THĂM TÙ' },
  { id: 11, type: 'prop',   deedNo: '06', name: 'NGUYỄN TẤT THÀNH', group: 'pine', price: 140, mortgage: 70, houseCost: 100, rents: [10, 50, 150, 450, 625, 750] },
  { id: 12, type: 'util',   deedNo: '27', name: 'CÔNG TY ĐIỆN LỰC', group: 'util', price: 150, printedPrice: 200, mortgage: 75, icon: 'bulb' },
  { id: 13, type: 'prop',   deedNo: '07', name: 'NGUYỄN TRÃI', group: 'pine', price: 140, mortgage: 70, houseCost: 100, rents: [10, 50, 150, 450, 625, 750] },
  { id: 14, type: 'prop',   deedNo: '08', name: 'AN DƯƠNG VƯƠNG', group: 'pine', price: 160, mortgage: 80, houseCost: 100, rents: [12, 60, 180, 500, 700, 900] },
  { id: 15, type: 'bus',    deedNo: '24', name: 'BẾN XE MIỀN TÂY', group: 'bus', price: 200, mortgage: 100 },
  { id: 16, type: 'prop',   deedNo: '09', name: 'HẬU GIANG', group: 'green', price: 180, mortgage: 90, houseCost: 100, rents: [14, 70, 200, 550, 750, 950] },
  { id: 17, type: 'chest',  name: 'KHÍ VẬN' },
  { id: 18, type: 'prop',   deedNo: '10', name: 'HÙNG VƯƠNG', group: 'green', price: 180, mortgage: 90, houseCost: 100, rents: [14, 70, 200, 550, 750, 950] },
  { id: 19, type: 'prop',   deedNo: '11', name: 'HUỲNH TẤN PHÁT', group: 'green', price: 200, mortgage: 100, houseCost: 100, rents: [16, 80, 220, 600, 800, 1000] },
  { id: 20, type: 'park',   name: 'BÃI ĐẬU XE MIỄN PHÍ' },
  { id: 21, type: 'prop',   deedNo: '12', name: 'PHẠM THẾ HIỂN', group: 'orange', price: 220, mortgage: 110, houseCost: 150, rents: [18, 90, 250, 700, 875, 1050] },
  { id: 22, type: 'chance', name: 'CƠ HỘI' },
  { id: 23, type: 'prop',   deedNo: '13', name: 'KHA VẠN CÂN', group: 'orange', price: 220, mortgage: 110, houseCost: 150, rents: [18, 90, 250, 700, 875, 1050] },
  { id: 24, type: 'prop',   deedNo: '14', name: 'NGUYỄN TRI PHƯƠNG', group: 'orange', price: 240, mortgage: 120, houseCost: 150, rents: [20, 100, 300, 750, 925, 1100] },
  { id: 25, type: 'bus',    deedNo: '25', name: 'BẾN XE CHỢ LỚN', group: 'bus', price: 200, mortgage: 100 },
  { id: 26, type: 'prop',   deedNo: '15', name: 'LÊ ĐẠI HÀNH', group: 'yellow', price: 260, mortgage: 130, houseCost: 150, rents: [22, 110, 330, 800, 975, 1150] },
  { id: 27, type: 'prop',   deedNo: '16', name: 'TRƯỜNG CHINH', group: 'yellow', price: 260, mortgage: 130, houseCost: 150, rents: [22, 110, 330, 800, 975, 1150] },
  { id: 28, type: 'util',   deedNo: '28', name: 'CÔNG TY CẤP NƯỚC', group: 'util', price: 150, printedPrice: 200, mortgage: 75, icon: 'water' },
  { id: 29, type: 'prop',   deedNo: '17', name: 'HOÀNG VĂN THỤ', group: 'yellow', price: 280, mortgage: 140, houseCost: 150, rents: [24, 120, 360, 850, 1025, 1200] },
  { id: 30, type: 'gojail', name: 'VÀO TÙ' },
  { id: 31, type: 'prop',   deedNo: '18', name: 'CỘNG HÒA', group: 'teal', price: 300, mortgage: 150, houseCost: 200, rents: [26, 130, 390, 900, 1100, 1275] },
  { id: 32, type: 'prop',   deedNo: '19', name: 'NGUYỄN KIỆM', group: 'teal', price: 300, mortgage: 150, houseCost: 200, rents: [26, 130, 390, 900, 1100, 1275] },
  { id: 33, type: 'chest',  name: 'KHÍ VẬN' },
  { id: 34, type: 'prop',   deedNo: '20', name: 'QUANG TRUNG', group: 'teal', price: 320, mortgage: 160, houseCost: 200, rents: [28, 150, 450, 1000, 1200, 1400] },
  { id: 35, type: 'bus',    deedNo: '26', name: 'BẾN XE MIỀN ĐÔNG', group: 'bus', price: 200, mortgage: 100 },
  { id: 36, type: 'chance', name: 'CƠ HỘI' },
  { id: 37, type: 'prop',   deedNo: '21', name: 'LŨY BÁN BÍCH', group: 'navy', price: 350, mortgage: 175, houseCost: 200, rents: [35, 175, 500, 1100, 1300, 1500] },
  { id: 38, type: 'tax',    name: 'THUẾ ĐẶC BIỆT', amount: 100, sub: 'Trả $100', flexible: false },
  { id: 39, type: 'prop',   deedNo: '22', name: 'TÂN KỲ TÂN QUÝ', group: 'navy', price: 400, mortgage: 200, houseCost: 200, rents: [50, 200, 600, 1400, 1700, 2000] }
];

export const BILLS = [
  { value: 1,    outer: '#0d9488', inner: '#e6f7f5', ink: '#0f766e', label: 'Xanh ngọc' },
  { value: 2,    outer: '#b91c1c', inner: '#fef08a', ink: '#991b1b', label: 'Vàng viền đỏ' },
  { value: 5,    outer: '#c2410c', inner: '#f8fafc', ink: '#c2410c', label: 'Trắng viền đỏ cam' },
  { value: 10,   outer: '#0284c7', inner: '#e0f2fe', ink: '#0369a1', label: 'Xanh dương nhạt' },
  { value: 50,   outer: '#1e3a8a', inner: '#dbeafe', ink: '#1e3a8a', label: 'Xanh dương đậm' },
  { value: 100,  outer: '#db2777', inner: '#fce7f3', ink: '#be185d', label: 'Hồng cánh sen' },
  { value: 500,  outer: '#65a30d', inner: '#ecfccb', ink: '#4d7c0f', label: 'Xanh lá mạ' },
  { value: 1000, outer: '#d97706', inner: '#fef3c7', ink: '#b45309', label: 'Vàng cam' },
  { value: 2000, outer: '#7e22ce', inner: '#f3e8ff', ink: '#6b21a8', label: 'Tím hoàng gia' }
];

export const CHANCE_CARDS = [
  { no: '01', title: 'Được bầu làm giám đốc', desc: 'Trả mỗi người $50', action: 'payEach', amount: 50 },
  { no: '02', title: 'Nhà Bank lộn tiền', desc: 'Lãnh $50', action: 'gain', amount: 50 },
  { no: '03', title: 'Kẻ gian móc túi', desc: 'Trả $15', action: 'pay', amount: 15 },
  { no: '04', title: 'Đi lùi 3 bước', desc: 'Lùi lại 3 ô và thực hiện ô dừng lại', action: 'back', steps: 3 },
  { no: '05', title: 'Đến ô NGUYỄN TRI PHƯƠNG', desc: 'Nếu đi ngang ô Bắt Đầu, lãnh $200', action: 'goto', target: 24 },
  { no: '06', title: 'Sửa chữa nhà', desc: 'Trả $25 / 1 nhà • Trả $100 / 1 khách sạn', action: 'repairs', house: 25, hotel: 100 },
  { no: '07', title: 'Vào tù', desc: 'Đi thẳng vào tù. Không đi ngang ô Bắt Đầu. Không được lãnh lương $200', action: 'jail' },
  { no: '08', title: 'Gặp lại cố nhân', desc: 'Lãnh $150', action: 'gain', amount: 150 },
  { no: '09', title: 'Tự Do Ra Tù', desc: 'Giữ lại để sử dụng hoặc bán.', action: 'jailFree', deck: 'chance' },
  { no: '10', title: 'Đến ô CÔNG TY gần nhất', desc: 'Có thể mua nếu chưa ai sở hữu. Nếu đã có người sở hữu thì thảy xúc xắc và trả 10 lần số điểm.', action: 'nearestUtil' },
  { no: '11', title: 'Đến ô BẮT ĐẦU', desc: 'Lãnh lương $200', action: 'goto', target: 0 },
  { no: '12', title: 'Đến ô TÂN KỲ TÂN QUÝ', desc: 'Tiến thẳng đến ô Tân Kỳ Tân Quý', action: 'goto', target: 39 },
  { no: '13', title: 'Đến ô NGUYỄN TẤT THÀNH', desc: 'Nếu đi ngang ô Bắt Đầu, lãnh $200', action: 'goto', target: 11 },
  { no: '14', title: 'Đến ô BẾN XE CẦN GIUỘC', desc: 'Nếu đi ngang ô Bắt Đầu, lãnh $200', action: 'goto', target: 5 },
  { no: '15', title: 'Đến ô bến xe gần nhất', desc: 'Trả tiền thuê gấp đôi cho người sở hữu, hoặc mua nếu còn trống', action: 'nearestBus' },
  { no: '16', title: 'Đến ô bến xe gần nhất', desc: 'Trả tiền thuê gấp đôi cho người sở hữu, hoặc mua nếu còn trống', action: 'nearestBus' }
];

export const CHEST_CARDS = [
  { no: '01', title: 'Trả tiền sửa đường', desc: 'Trả $40 / 1 nhà • Trả $115 / 1 khách sạn', action: 'repairs', house: 40, hotel: 115 },
  { no: '02', title: 'Đoạt giải Á Hậu', desc: 'Lãnh $10', action: 'gain', amount: 10 },
  { no: '03', title: 'Nhà Bank lộn tiền', desc: 'Lãnh $200', action: 'gain', amount: 200 },
  { no: '04', title: 'Lãnh tiền thừa kế', desc: 'Lãnh $100', action: 'gain', amount: 100 },
  { no: '05', title: 'Trả tiền khám bệnh', desc: 'Trả $50', action: 'pay', amount: 50 },
  { no: '06', title: 'Trả tiền bệnh viện', desc: 'Trả $100', action: 'pay', amount: 100 },
  { no: '07', title: 'Quà Giáng Sinh', desc: 'Lãnh $100', action: 'gain', amount: 100 },
  { no: '08', title: 'Cho con đi học', desc: 'Trả $150', action: 'pay', amount: 150 },
  { no: '09', title: 'Nhận tiền phục vụ', desc: 'Lãnh $25', action: 'gain', amount: 25 },
  { no: '10', title: 'Đến ô Bắt Đầu', desc: 'Lãnh lương $200', action: 'goto', target: 0 },
  { no: '11', title: 'Khai trương nhà hát', desc: 'Thu mỗi người chơi $50', action: 'collectEach', amount: 50 },
  { no: '12', title: 'Lãnh lương hưu', desc: 'Lãnh $200', action: 'gain', amount: 200 },
  { no: '13', title: 'Tự Do Ra Tù', desc: 'Giữ lại để sử dụng hoặc bán.', action: 'jailFree', deck: 'chest' },
  { no: '14', title: 'Vào Tù', desc: 'Đi thẳng vào tù. Không đi ngang ô Bắt Đầu. Không được lãnh lương $200', action: 'jail' },
  { no: '15', title: 'Quà khuyến mãi', desc: 'Lãnh $50', action: 'gain', amount: 50 },
  { no: '16', title: 'Làm thêm giờ', desc: 'Lãnh $20', action: 'gain', amount: 20 }
];

export const PLAYER_PALETTE = [
  { color: '#ef4444', hex: 0xef4444, bg: '#fee2e2', label: 'Đỏ', short: 'P1' },
  { color: '#2563eb', hex: 0x2563eb, bg: '#dbeafe', label: 'Xanh dương', short: 'P2' },
  { color: '#16a34a', hex: 0x16a34a, bg: '#dcfce7', label: 'Xanh lá', short: 'P3' },
  { color: '#f59e0b', hex: 0xf59e0b, bg: '#fef3c7', label: 'Vàng cam', short: 'P4' }
];

export function breakdownCash(amount) {
  const result = [];
  let rem = Math.max(0, Math.floor(amount));
  const denoms = [2000, 1000, 500, 100, 50, 10, 5, 2, 1];
  for (const d of denoms) {
    const cnt = Math.floor(rem / d);
    if (cnt > 0) {
      result.push({ value: d, count: cnt });
      rem -= cnt * d;
    }
  }
  return result;
}
