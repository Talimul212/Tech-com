export const guides = [
  {
    slug: "check-a-used-laptop",
    title: "How to check a used laptop before you pay",
    summary: "Ten minutes of checks that catch most expensive problems.",
    image: "/images/products/dell-latitude.jpg",
    body: [
      ["Start with the battery", "On Windows, open a terminal and run powercfg /batteryreport. Compare full charge capacity with design capacity. Below about 70%, plan for a replacement. On a Mac, hold Option and open Apple menu, System Information, Power."],
      ["Look at the screen on white and black", "Open a plain white image, then a black one, at full screen. White shows dead pixels and yellow patches. Black shows light leaking in from the edges."],
      ["Try every key and port", "Type in a text editor and press each key once. Plug something into every USB port, and test the charger, headphones, Wi-Fi, camera and microphone."],
      ["Check the owner's accounts are gone", "A Mac must be signed out of iCloud and a Windows laptop should have no leftover work account. If a BIOS password appears, do not buy it."],
    ],
  },
  {
    slug: "reset-before-you-sell",
    title: "What to wipe before you sell a phone or laptop",
    summary: "Protect your accounts, and save the buyer from a locked device.",
    image: "/images/products/iphone-11-pro.jpg",
    body: [
      ["Back up first", "Copy photos, chats and two-factor codes to your new device. Open the backup and check that it works before you erase anything."],
      ["Sign out, then erase", "On iPhone, sign out of iCloud in Settings, then choose Erase All Content and Settings. On Android, remove your Google account before the factory reset. Otherwise the phone stays locked to you."],
      ["Remove it from your account", "Open your Apple or Google account on another device and remove the old one from the list. Take out the SIM and memory card."],
    ],
  },
  {
    slug: "how-much-memory",
    title: "How much memory and storage do you need?",
    summary: "Pay for what you will use, and skip what you will not.",
    image: "/images/products/macbook-pro-16.jpg",
    body: [
      ["8 GB of memory", "Enough for browsing, documents and video calls. It starts to feel slow with many tabs open beside large apps."],
      ["16 GB of memory", "A sensible choice for programming, photo editing and most games. On many thin laptops the memory is soldered, so you cannot add more later."],
      ["Storage", "Choose an SSD over a larger hard disk every time. 256 GB suits cloud users. Choose 512 GB if you keep games, videos or project files."],
    ],
  },
] as const;
