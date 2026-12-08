# หนึ่งหรือสอง (One or Two) — คู่มือชีวิตของคนโสดและคู่รัก

เว็บ static ล้วน (HTML/CSS/JS) ไม่มีขั้นตอน build ไม่ต้องติดตั้งอะไร

```
public/
  index.html            หน้าแรก เลือกคู่มือ + ทางลัดข้ามคู่มือ
  single.html           คู่มือคนโสด (ธีมไวน์)
  couple.html           คู่มือคู่รัก (ธีมเขียว)
  data-single.js        เนื้อหาภาษาไทย คู่มือคนโสด
  data-couple.js        เนื้อหาภาษาไทย คู่มือคู่รัก
  en-single.js          เนื้อหาภาษาอังกฤษ คู่มือคนโสด (โหลดเมื่อกดปุ่ม EN)
  en-couple.js          เนื้อหาภาษาอังกฤษ คู่มือคู่รัก (โหลดเมื่อกดปุ่ม EN)
  i18n.js               ข้อความเมนู ชื่อบท คำสรุป คำแนะนำ คำถามเกม และหมายเหตุ ทั้งไทย/อังกฤษ
  app.js                ตัวอ่าน สารบัญเลื่อนตามตำแหน่ง เกมทดสอบ ปุ่มภาษา ปุ่มบันทึกภาพ
  styles-*.css, extra.css, _headers
  favicon.svg / favicon-32.png / apple-touch-icon.png   ไอคอนหยินหยาง
wrangler.jsonc          ใช้เมื่อ deploy แบบ Workers (ไม่จำเป็นสำหรับ Pages)
```

## วิธี deploy (แผนฟรี) — แนะนำ: GitHub + Cloudflare

1. สร้าง repo ใหม่บน GitHub (แยกจากเว็บเดิม) แล้วอัปโหลดทั้งโฟลเดอร์นี้ขึ้นไป
2. Cloudflare Dashboard → Workers & Pages → Create → เชื่อมกับ Git → เลือก repo นี้
3. ตั้งค่า: Framework = None, Build command = เว้นว่าง, Build output directory = `public`
   (ถ้าเลือกแบบ Workers ให้ Deploy command = `npx wrangler deploy` ซึ่งอ่านค่าจาก wrangler.jsonc)
4. กด Save and Deploy จะได้ลิงก์ `ชื่อโปรเจกต์.pages.dev` (หรือ `.workers.dev`)
5. ต่อไปแก้ไฟล์แล้ว push ขึ้น GitHub ระบบจะ deploy ให้เองทุกครั้ง และย้อนเวอร์ชันได้

ทางเลือกที่เร็วกว่าแต่ไม่มีประวัติเวอร์ชัน: Workers & Pages → Create → Upload assets แล้วลากโฟลเดอร์ `public` ไปวาง

## หมายเหตุสำหรับผู้ดูแล
- ปุ่ม "บันทึกเป็นภาพ" โหลดไลบรารี html2canvas 1.4.1 จาก cdnjs ตอนกดครั้งแรก ต้องมีอินเทอร์เน็ต และต้องเปิดผ่านเว็บ (ไม่ใช่เปิดไฟล์ตรง ๆ)
- ภาษาอังกฤษครอบคลุมทั้งเมนู เนื้อหาทุกหัวข้อ แบบฟอร์ม และคำถามเกม
- แก้หมายเหตุด้านกฎหมายได้ที่คีย์ `notice` ใน `i18n.js` (ทั้งไทยและอังกฤษ)
- หลังแก้ไฟล์ .js/.css แล้ว deploy ให้เปลี่ยนเลข `?v=4` ในไฟล์ .html เพื่อให้เบราว์เซอร์โหลดไฟล์ใหม่
- ลิงก์กลับเว็บหลัก ATER Studio (https://ater-studio.pages.dev/) อยู่ 3 จุด: หน้าแรก (ปุ่มมุมซ้ายบนและแถบท้ายหน้า), เมนูข้างของคู่มือ และแถบท้ายหน้าของทุกบท แก้ลิงก์ได้ที่ `index.html` และที่ `build` ของไฟล์ `couple.html` / `single.html` (ค้นคำว่า `ater-studio`)
