import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";

/*
 * Listings carried over from version 1 (MongoDB). The text is tidied, the facts are unchanged.
 * - Catalogue prices were in dollars; they are converted at TAKA_PER_DOLLAR.
 * - Version 1 had no condition field for these rows, so GOOD is assumed.
 * - The old photos belonged to other websites, so a free photo of a similar device is used and the text says so.
 * - One of the five old adverts was an exact duplicate and is left out.
 */
const TAKA_PER_DOLLAR = 120;
const PHOTO_NOTE = "\n\nThe photo shows a similar device.";

const catalogue = [
  ["HP Pavilion 15-eg2950nd", "HP", "hp-elitebook", 787, { Processor: "Core i5, 12th gen", Graphics: "Intel Iris Xe", Display: "15-inch" }, "A 15-inch laptop suited to photo editing and text work. Photos and videos render quickly with Intel Iris Xe graphics."],
  ["HP Spectre x360 14-ef0970nd", "HP", "hp-spectre", 899, { Processor: "Core i5, 12th gen", Memory: "8 GB", Storage: "512 GB SSD", Display: "13.5-inch touch" }, "Runs Windows 11 Home with Intel Iris Xe graphics and a WUXGA+ touch display."],
  ["Dell XPS 13 2-in-1", "Dell", "dell-xps-graphite", 1199, { Processor: "Core i7-1250U", Memory: "16 GB", Storage: "512 GB SSD", Display: "13-inch 3K touch" }, "A 13-inch 2-in-1 with Windows 11 Pro. Works with the optional XPS Stylus and XPS Folio."],
  ["Dell XPS 15.6-inch Creator Laptop", "Dell", "dell-xps-white", 1000, { Processor: "Intel Core, 12th gen", Display: "15.6-inch" }, "A portable 15.6-inch laptop made for creators."],
  ["Lenovo Yoga 7i 16-inch, Storm Grey", "Lenovo", "surface-laptop", 649, { Processor: "Core i7-12700H", Graphics: "Intel Arc A370M 4 GB", Memory: "16 GB", Storage: "512 GB SSD", Display: "16-inch WQXGA touch" }, "Intel Evo laptop with a 2560 x 1600 IPS touch screen, 400 nits and 100% sRGB. Runs Windows 11 Home."],
  ["Lenovo Yoga 6 13-inch, Dark Teal", "Lenovo", "surface-laptop", 629, { Processor: "Ryzen 4000 series", Memory: "8 GB", Storage: "256 GB SSD", Display: "13.3-inch Full HD touch" }, "A light multitouch laptop with AMD Radeon graphics."],
] as const;

const adverts = [
  ["Lenovo Core i5 Gaming Laptop, GTX 1650", "Lenovo", "lenovo-legion", 23400, 42400, "2022-11-02", "Banani, Dhaka", { Processor: "Core i5-10500H", Graphics: "GTX 1650 4 GB", Memory: "8 GB", Storage: "256 GB SSD + 1 TB HDD" }, "Backlit keyboard and a USB-C port."],
  ["Lenovo Ryzen 5 5500U Laptop", "Lenovo", "surface-laptop", 24300, 51600, "2022-10-30", "Bandarban Sadar", { Processor: "Ryzen 5 5500U", Memory: "8 GB", Storage: "512 GB SSD", Display: "15.6-inch Full HD" }, "Six-core processor with fast NVMe storage."],
  ["Dell Inspiron 3511", "Dell", "dell-latitude", 24000, 55000, "2023-04-04", "Bandarban Sadar", { Processor: "Core i3-1115G4", Memory: "8 GB", Storage: "256 GB SSD", Display: "15.6-inch Full HD" }, "Comes with Windows 10 Home and MS Office."],
  ["HP 15s-fq3617TU", "HP", "hp-elitebook", 16300, 46200, "2021-02-24", "Bandarban Sadar", { Processor: "Celeron N4500", Memory: "4 GB", Storage: "256 GB SSD", Display: "15.6-inch Full HD" }, "Dual speakers and a USB-C port."],
] as const;

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL, max: 1 }),
});
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function main() {
  // No password is set, so nobody can log in to this account.
  await db.user.upsert({
    where: { id: "legacy-seller" }, update: {},
    create: { id: "legacy-seller", name: "Tech.com Archive", email: "archive@example.com", role: "SELLER" },
  });
  const common = { condition: "GOOD", sellerId: "legacy-seller" } as const;
  const rows = [
    ...adverts.map(([title, brand, photo, price, originalPrice, bought, location, specs, text]) => ({
      brand, data: { ...common, title, price, originalPrice, location, specs, purchasedAt: new Date(bought), image: photo, description: text + PHOTO_NOTE },
    })),
    ...catalogue.map(([title, brand, photo, dollars, specs, text]) => ({
      brand, data: { ...common, title, price: dollars * TAKA_PER_DOLLAR, originalPrice: dollars * TAKA_PER_DOLLAR, location: "Dhaka", specs, image: photo, description: text + PHOTO_NOTE },
    })),
  ];
  const category = await db.category.upsert({ where: { slug: "laptops" }, update: {}, create: { slug: "laptops", name: "Laptops" } });
  for (const [i, { brand, data }] of rows.entries()) {
    const b = await db.brand.upsert({ where: { slug: slugify(brand) }, update: {}, create: { slug: slugify(brand), name: brand } });
    const slug = `${slugify(data.title)}-v1`;
    await db.product.upsert({
      where: { slug }, update: {},
      create: {
        ...data, specs: data.specs as Prisma.InputJsonObject, image: `/images/products/${data.image}.jpg`, slug,
        categoryId: category.id, brandId: b.id, createdAt: new Date(Date.UTC(2023, 3, 1 + i)),
      },
    });
  }
  console.log(`Imported ${rows.length} listings from version 1.`);
}

main().finally(() => db.$disconnect());
