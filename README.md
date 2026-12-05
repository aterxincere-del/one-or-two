# หนึ่งหรือสอง — คู่มือชีวิตของคนโสดและคู่รัก

เว็บ static ล้วน (HTML/CSS/JS) ไม่มีขั้นตอน build ไม่ต้องติดตั้งอะไร

```
public/
  index.html          หน้าแรก เลือกคู่มือ + ทางลัดข้ามคู่มือ
  single.html         คู่มือคนโสด (ธีมไวน์)
  couple.html         คู่มือคู่รัก (ธีมเขียว)
  data-single.js      เนื้อหาคู่มือคนโสด
  data-couple.js      เนื้อหาคู่มือคู่รัก
  app.js              ตัวอ่าน เกมทดสอบ และสวิตช์บทพูด ผม…ครับ / หนู…ค่ะ
  styles-*.css, extra.css, _headers
wrangler.jsonc        ใช้เมื่อ deploy แบบ Workers (ไม่จำเป็นสำหรับ Pages)
```

## วิธี deploy (แผนฟรี) — แนะนำ: GitHub + Cloudflare

1. สร้าง repo ใหม่บน GitHub (แยกจากเว็บเดิม) แล้วอัปโหลดทั้งโฟลเดอร์นี้ขึ้นไป
2. Cloudflare Dashboard → Workers & Pages → Create → เชื่อมกับ Git → เลือก repo นี้
3. ตั้งค่า: Framework = None, Build command = เว้นว่าง, Build output directory = `public`
   (ถ้าเลือกแบบ Workers ให้ Deploy command = `npx wrangler deploy` ซึ่งอ่านค่าจาก wrangler.jsonc)
4. กด Save and Deploy จะได้ลิงก์ `ชื่อโปรเจกต์.pages.dev` (หรือ `.workers.dev`)
5. ต่อไปแก้ไฟล์แล้ว push ขึ้น GitHub ระบบจะ deploy ให้เองทุกครั้ง และย้อนเวอร์ชันได้

ทางเลือกที่เร็วกว่าแต่ไม่มีประวัติเวอร์ชัน: Workers & Pages → Create → Upload assets แล้วลากโฟลเดอร์ `public` ไปวาง

## แก้เนื้อหา
เนื้อหาอยู่ใน `data-single.js` และ `data-couple.js` ส่วนบทพูดที่สลับชาย/หญิงได้อยู่ใน `<span class="say" data-m="…" data-f="…">`
