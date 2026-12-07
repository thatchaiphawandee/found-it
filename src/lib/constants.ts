// Fixed lists keep data consistent, which is what makes matching work:
// "Library" vs "the library" would never match as free text. Edit to fit your school.
// The database stores the English value; TH gives the Thai label shown on screen,
// so the UI language can change without touching stored data.
export const CATEGORIES = [
  "Bottle", "Wallet", "Phone", "Electronics", "Keys", "Bag", "Clothing",
  "Stationery", "Book", "ID card", "Accessories", "Sports gear", "Other",
] as const;

export const COLORS = [
  "Black", "White", "Gray", "Blue", "Navy", "Red", "Pink", "Purple",
  "Green", "Yellow", "Orange", "Brown", "Silver", "Gold", "Multicolor",
] as const;

export const LOCATIONS = [
  "Library", "Canteen", "Gym", "Sports field", "Auditorium", "Science building",
  "Main building", "Computer lab", "Parking lot", "School bus", "Other",
] as const;

const TH: Record<string, string> = {
  // categories
  Bottle: "ขวดน้ำ/กระบอกน้ำ", Wallet: "กระเป๋าสตางค์", Phone: "โทรศัพท์", Electronics: "อุปกรณ์อิเล็กทรอนิกส์",
  Keys: "กุญแจ", Bag: "กระเป๋า", Clothing: "เสื้อผ้า", Stationery: "เครื่องเขียน", Book: "หนังสือ",
  "ID card": "บัตรประจำตัว", Accessories: "เครื่องประดับ", "Sports gear": "อุปกรณ์กีฬา", Other: "อื่น ๆ",
  // colors
  Black: "ดำ", White: "ขาว", Gray: "เทา", Blue: "ฟ้า/น้ำเงิน", Navy: "กรมท่า", Red: "แดง", Pink: "ชมพู",
  Purple: "ม่วง", Green: "เขียว", Yellow: "เหลือง", Orange: "ส้ม", Brown: "น้ำตาล", Silver: "เงิน",
  Gold: "ทอง", Multicolor: "หลายสี",
  // locations
  Library: "ห้องสมุด", Canteen: "โรงอาหาร", Gym: "โรงยิม", "Sports field": "สนามกีฬา", Auditorium: "หอประชุม",
  "Science building": "อาคารวิทยาศาสตร์", "Main building": "อาคารเรียนหลัก", "Computer lab": "ห้องคอมพิวเตอร์",
  "Parking lot": "ลานจอดรถ", "School bus": "รถรับส่งนักเรียน",
};

export const th = (value: string) => TH[value] ?? value;

export const PAGE_SIZE = 12;
