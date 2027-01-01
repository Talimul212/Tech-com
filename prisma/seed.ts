import "dotenv/config";
import { randomBytes } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL, max: 1 }),
});

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const users = [
  { id: "demo-admin", name: "Demo Admin", email: "admin@example.com", role: "ADMIN" },
  { id: "demo-seller", name: "Nabila Store", email: "seller@example.com", role: "SELLER" },
  { id: "demo-seller-2", name: "Gadget Corner", email: "seller2@example.com", role: "SELLER" },
  { id: "demo-buyer", name: "Demo Buyer", email: "buyer@example.com", role: "BUYER" },
] as const;

type Row = [
  title: string, category: string, brand: string, image: string, price: number, original: number,
  condition: "EXCELLENT" | "GOOD" | "FAIR", location: string, tags: string[], specs: Record<string, string>,
  description: string, advertised?: boolean,
];

const rows: Row[] = [
  ["Mi Smart Band", "Watches", "Xiaomi", "mi-band", 1800, 3500, "FAIR", "Mirpur, Dhaka", ["Fitness", "Under ৳20k"], { Display: "AMOLED", Strap: "Black silicone" }, "Fitness band with heart-rate and sleep tracking. Light scratches on the strap clasp. Charger included."],
  ["Wired Studio Headphones", "Audio", "Other", "aiaiai-headphones", 6500, 14000, "GOOD", "Banani, Dhaka", ["Creator", "Under ৳20k"], { Type: "On-ear, wired", Cable: "3.5 mm" }, "Wired headphones with a brown leather band and metal cups. Pads were replaced this year and the cable has no crackle."],
  ["Sony Extra Bass Headphones", "Audio", "Sony", "sony-headphones", 2400, 4800, "GOOD", "Khulshi, Chattogram", ["Student pick", "Under ৳20k"], { Type: "On-ear, wired", Cable: "3.5 mm" }, "Grey on-ear headphones with a folding band. Clean pads and balanced sound on both sides."],
  ["Beats Solo3 Wireless", "Audio", "Beats", "beats-headphones", 9800, 22000, "EXCELLENT", "Dhanmondi, Dhaka", ["Wireless", "Under ৳20k"], { Type: "On-ear, Bluetooth", Battery: "Up to 40 h when new" }, "Matte black, used only at a desk. Comes with the case and charging cable."],
  ["Apple Watch Series 4, 44 mm", "Watches", "Apple", "apple-watch-4", 13500, 48000, "GOOD", "Uttara, Dhaka", ["Fitness", "Under ৳20k"], { Size: "44 mm", Battery: "86% health" }, "Space grey aluminium with a black sport band. One hairline on the glass that disappears when the screen is on."],
  ["Apple Watch Series 5, 40 mm", "Watches", "Apple", "apple-watch-5", 18500, 52000, "EXCELLENT", "Gulshan, Dhaka", ["Fitness", "Under ৳20k"], { Size: "40 mm", Battery: "90% health" }, "Always-on display with a dark leather loop. Unpaired from iCloud and ready to set up."],
  ["iPhone X 64 GB", "Phones", "Apple", "iphone-x", 21500, 115000, "FAIR", "Zindabazar, Sylhet", ["Student pick"], { Storage: "64 GB", Battery: "79% health", Network: "4G" }, "Works well, with visible wear on the steel frame. Face ID and both cameras tested. Battery will need replacing within a year."],
  ["iPad Pro 12.9-inch 256 GB", "Tablets", "Apple", "ipad-pro-12", 78000, 145000, "GOOD", "Bashundhara, Dhaka", ["Creator", "USB-C"], { Storage: "256 GB", Display: "12.9-inch", Port: "USB-C" }, "Large-screen iPad for drawing and notes. Small mark on one corner. No Apple Pencil in the box."],
  ["iPad Pro 11-inch with Pencil", "Tablets", "Apple", "ipad-pro-11", 64000, 118000, "EXCELLENT", "Dhanmondi, Dhaka", ["Creator", "USB-C"], { Storage: "128 GB", Display: "11-inch", Port: "USB-C" }, "Always kept in a case, with a screen protector from day one. Apple Pencil included.", true],
  ["iPhone 11 Pro 256 GB", "Phones", "Apple", "iphone-11-pro", 42000, 139000, "GOOD", "Banani, Dhaka", ["Creator"], { Storage: "256 GB", Battery: "84% health", Network: "4G" }, "Space grey with three working cameras. Light marks on the frame. Box and cable included."],
  ["iPhone 12 128 GB", "Phones", "Apple", "iphone-12", 46500, 108000, "EXCELLENT", "Agrabad, Chattogram", ["5G"], { Storage: "128 GB", Battery: "88% health", Network: "5G" }, "One owner. No scratches on the glass and True Tone still works. Signed out of iCloud."],
  ["Samsung Galaxy S21+ 5G", "Phones", "Samsung", "galaxy-s21", 38500, 105000, "EXCELLENT", "Mirpur, Dhaka", ["5G", "USB-C"], { Memory: "8 GB", Storage: "256 GB", Network: "5G" }, "Phantom Violet with the original box. The display has no burn-in and the back glass is clean.", true],
  ["Microsoft Surface Laptop", "Laptops", "Microsoft", "surface-laptop", 58000, 125000, "GOOD", "Gulshan, Dhaka", ["Touchscreen", "Business"], { Processor: "Core i5", Memory: "8 GB", Storage: "256 GB SSD", Display: "13.5-inch touch" }, "Platinum finish with the fabric keyboard. Slight shine on the palm rest. Battery lasts a working morning."],
  ["HP EliteBook 840 G7", "Laptops", "HP", "hp-elitebook", 54500, 135000, "GOOD", "Motijheel, Dhaka", ["Business", "USB-C"], { Processor: "Core i5, 10th gen", Memory: "16 GB", Storage: "512 GB SSD", Display: "14-inch Full HD" }, "Former office laptop with a fresh Windows install. Faint sticker mark near the keyboard, all ports tested."],
  ["MacBook Air 13-inch, Space Grey", "Laptops", "Apple", "macbook-air-grey", 57000, 128000, "GOOD", "Uttara, Dhaka", ["Student pick", "USB-C"], { Processor: "Core i5", Memory: "8 GB", Storage: "256 GB SSD", Display: "13.3-inch Retina" }, "Light laptop for classes and writing. Small dent near one corner. Charger included."],
  ["Lenovo Legion Gaming Laptop", "Laptops", "Lenovo", "lenovo-legion", 92000, 165000, "GOOD", "Bashundhara, Dhaka", ["Gaming", "Creator"], { Processor: "Ryzen 7", Memory: "16 GB", Storage: "512 GB SSD", Graphics: "RTX 3060 6 GB" }, "Runs cool after a recent clean and new thermal paste. Backlit keyboard. The 230 W charger is included.", true],
  ["HP Spectre x360 13-inch", "Laptops", "HP", "hp-spectre", 76000, 168000, "EXCELLENT", "Dhanmondi, Dhaka", ["2-in-1", "Touchscreen", "USB-C"], { Processor: "Core i7, 8th gen", Memory: "16 GB", Storage: "512 GB SSD", Display: "13.3-inch touch" }, "Folds flat into a tablet and both hinges are firm. Gold edges with no chips."],
  ["MacBook Pro 16-inch", "Laptops", "Apple", "macbook-pro-16", 118000, 285000, "GOOD", "Banani, Dhaka", ["Creator", "USB-C"], { Processor: "Core i7", Memory: "16 GB", Storage: "512 GB SSD", Display: "16-inch Retina" }, "Large, colour-accurate screen for editing. Battery at 82% health. Keyboard and speakers tested."],
  ["Dell XPS 15, Graphite", "Laptops", "Dell", "dell-xps-graphite", 112000, 235000, "EXCELLENT", "Gulshan, Dhaka", ["Creator", "USB-C"], { Processor: "Core i7, 10th gen", Memory: "16 GB", Storage: "512 GB SSD", Display: "15.6-inch" }, "Thin-bezel display in a solid aluminium body. Used mostly with an external keyboard, so the keys look new."],
  ["MacBook Air 13-inch, Silver", "Laptops", "Apple", "macbook-air-silver", 48000, 115000, "GOOD", "Khulshi, Chattogram", ["Student pick"], { Processor: "Core i5", Memory: "8 GB", Storage: "256 GB SSD", Display: "13.3-inch" }, "Classic silver Air with a battery replaced last year. Good for browsing, documents and video calls."],
  ["Dell XPS 13, Frost White", "Laptops", "Dell", "dell-xps-white", 89000, 178000, "EXCELLENT", "Dhanmondi, Dhaka", ["Business", "USB-C"], { Processor: "Core i7, 10th gen", Memory: "16 GB", Storage: "512 GB SSD", Display: "13.4-inch" }, "White palm rest without stains. Weighs about 1.2 kg and fits in a small bag. Charger included.", true],
  ["Dell Latitude 7400", "Laptops", "Dell", "dell-latitude", 52000, 142000, "EXCELLENT", "Motijheel, Dhaka", ["Business", "USB-C"], { Processor: "Core i5, 8th gen", Memory: "16 GB", Storage: "256 GB SSD", Display: "14-inch Full HD" }, "Business laptop with a carbon-fibre finish. Battery health is 91% and every port is tested.", true],
];

/** Past demo orders, so the dashboards open with something to show. */
async function seedSales() {
  const daysAgo = [
    172, 166, 158, 151, 149, 140, 133, 128, 121, 119, 112, 108, 101, 97, 94, 88, 85, 80, 77, 73, 72, 69, 66, 63, 60, 59, 55, 52, 51, 47, 45,
    44, 41, 38, 37, 34, 31, 30, 27, 25, 23, 20, 18, 16, 15, 13, 11, 9, 8, 6, 4, 3, 2, 1,
  ];
  for (const [i, days] of daysAgo.entries()) {
    const [title, category, brand, image, price, originalPrice, condition, location, , specs, description] = rows[(i * 5 + 3) % rows.length];
    const when = new Date(Date.now() - days * 86_400_000);
    const open = days < 5;
    const slug = `demo-sale-${i + 1}`;
    if (await db.product.count({ where: { slug } })) continue;
    await db.product.create({
      data: {
        slug, title, description, price, originalPrice, condition, location, specs, image: `/images/products/${image}.jpg`,
        status: open ? "RESERVED" : "SOLD", createdAt: new Date(when.getTime() - 5 * 86_400_000),
        seller: { connect: { id: i % 3 ? "demo-seller" : "demo-seller-2" } },
        category: { connect: { slug: slugify(category) } },
        brand: { connect: { slug: slugify(brand) } },
        orders: {
          create: {
            id: slug, buyerId: "demo-buyer", total: price, phone: "01700000000", address: "House 12, Road 5, Dhanmondi, Dhaka",
            paymentMethod: "COD", paymentStatus: open ? "UNPAID" : "PAID", status: open ? (["PENDING", "CONFIRMED", "SHIPPED"] as const)[i % 3] : "DELIVERED",
            createdAt: new Date(when.getTime() - (open ? 0 : 1 + (i % 4)) * 86_400_000), updatedAt: when,
          },
        },
      },
    });
  }
}

async function main() {
  const password = process.env.SEED_PASSWORD || randomBytes(9).toString("base64url");
  const hash = await hashPassword(password);

  for (const u of users) {
    await db.user.upsert({ where: { id: u.id }, create: { ...u, emailVerified: true }, update: { role: u.role } });
    await db.account.upsert({
      where: { id: `${u.id}-password` },
      create: { id: `${u.id}-password`, accountId: u.id, providerId: "credential", userId: u.id, password: hash },
      update: { password: hash },
    });
  }

  const named = (name: string) => ({
    connectOrCreate: { where: { slug: slugify(name) }, create: { slug: slugify(name), name } },
  });

  const products = rows;
  for (const [i, r] of products.entries()) {
    const [title, category, brand, image, price, originalPrice, condition, location, tags, specs, description, advertised] = r;
    const slug = slugify(title);
    await db.product.upsert({
      where: { slug },
      update: {},
      create: {
        slug, title, description, price, originalPrice, condition, location, specs,
        advertised: advertised ?? false,
        image: `/images/products/${image}.jpg`,
        purchasedAt: new Date(Date.UTC(2023, i % 12, 10)),
        createdAt: new Date(Date.now() - (products.length - i) * 3_600_000),
        seller: { connect: { id: i % 2 ? "demo-seller" : "demo-seller-2" } },
        category: named(category),
        brand: named(brand),
        tags: { connectOrCreate: tags.map((t) => named(t).connectOrCreate) },
      },
    });
  }
  await seedSales();
  console.log(`Seeded ${products.length} devices and ${users.length} demo accounts.`);
  console.log(process.env.SEED_PASSWORD ? "Demo password: SEED_PASSWORD from .env" : `Demo password: ${password}`);
}

main().finally(() => db.$disconnect());
