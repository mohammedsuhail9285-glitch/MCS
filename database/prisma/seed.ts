/**
 * Maharaja Cycle Stores — idempotent development seed.
 *
 * Safe to run repeatedly without wiping existing data (uses upsert / findUnique).
 * Set FORCE_RESET_SEED=1 only if you intentionally want a clean reset in dev.
 *
 * Run: npm --prefix backend run db:seed
 */
import "dotenv/config";
import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const IMG = {
  mountain: "/images/products/mountain.jpg",
  road: "/images/products/road.jpg",
  hybrid: "/images/products/hybrid.jpg",
  city: "/images/products/city.jpg",
  kids: "/images/products/kids.jpg",
  electric: "/images/products/electric.jpg",
  detail: "/images/banners/detail-drivetrain.jpg",
  hero: "/images/banners/hero.jpg",
  city_life: "/images/banners/lifestyle-city.jpg",
  workshop: "/images/banners/workshop.jpg",
};

interface ProductSeed {
  name: string;
  slug: string;
  category: string;
  brand: string;
  price: number;
  compareAtPrice?: number;
  description: string;
  shortDescription: string;
  material: string;
  wheelSize: string;
  gearCount: number;
  brakeType: string;
  suspensionType: string;
  weight: number;
  hsnCode?: string;
  gstRate?: number;
  flags?: { featured?: boolean; newArrival?: boolean; bestseller?: boolean };
  tags: string[];
  sizes: string[];
  colors: { name: string; hex: string }[];
  stockPattern?: number[];
}

const products: ProductSeed[] = [
  {
    name: "Hero Cycles Sprint Next 29T",
    slug: "ridgefire-29-trail",
    category: "mountain-bikes",
    brand: "Hero Cycles",
    price: 16499,
    compareAtPrice: 18999,
    hsnCode: "87120010",
    gstRate: 5,
    shortDescription: "Rugged 29er trail and highway MTB tuned for Pollachi roads and weekend hill climbs.",
    description:
      "The Ridgefire 29 Trail is our do-everything trail platform. A hydroformed aluminium frame keeps the ride light and lively while 130 mm of front travel and a balanced geometry give you composure when the trail turns technical.\n\nA 1x12 drivetrain keeps shifting simple and reliable, and wide 29-inch tyres roll fast on climbs before biting hard into loose corners. Whether you are linking singletrack after work or planning a full day in the hills, the Ridgefire is ready.\n\nEvery bicycle is assembled and safety-checked by our workshop before dispatch. Sample specification shown for development — confirm final specification with the shop.",
    material: "Aluminium",
    wheelSize: "29\"",
    gearCount: 12,
    brakeType: "Hydraulic disc",
    suspensionType: "Hardtail (130 mm fork)",
    weight: 13.8,
    flags: { featured: true, bestseller: true, newArrival: true },
    tags: ["trail", "29er", "hardtail"],
    sizes: ["S", "M", "L", "XL"],
    colors: [
      { name: "Forest Green", hex: "#2F4A3C" },
      { name: "Graphite", hex: "#2B2F33" },
    ],
    stockPattern: [8, 5, 3, 0],
  },
  {
    name: "Hercules Roadeo A250 27.5",
    slug: "granite-fs-27-5",
    category: "mountain-bikes",
    brand: "Hercules",
    price: 19499,
    compareAtPrice: 22999,
    hsnCode: "87120010",
    gstRate: 5,
    shortDescription: "Aggressive 27.5-inch MTB with dual disc brakes and front suspension for rough terrain.",
    description:
      "Granite FS pairs a four-bar suspension platform with a stiff alloy frame for a ride that stays calm when the terrain does not. The 27.5-inch wheels keep the bike playful and quick to change direction.\n\nA trunnion-mounted rear shock and 140 mm fork soak up repeated hits, while the slack front end and short stem put you in control on steep, rocky sections. This is a bike built for riders who want to explore beyond the trail centre.",
    material: "Aluminium",
    wheelSize: "27.5\"",
    gearCount: 12,
    brakeType: "Hydraulic disc (4-piston)",
    suspensionType: "Full suspension (140 mm)",
    weight: 15.6,
    flags: { featured: true },
    tags: ["enduro", "full-suspension", "27.5"],
    sizes: ["S", "M", "L"],
    colors: [{ name: "Slate", hex: "#4B5563" }],
    stockPattern: [4, 6, 2],
  },
  {
    name: "Montra Madrock 29",
    slug: "summit-hardtail",
    category: "mountain-bikes",
    brand: "Montra",
    price: 22999,
    compareAtPrice: 25999,
    hsnCode: "87120010",
    gstRate: 5,
    shortDescription: "Lightweight 6061 alloy hardtail with Shimano gearing for trails and fitness rides.",
    description:
      "The Summit Hardtail strips trail riding back to its essentials: a strong frame, reliable components and a position that feels natural from the first pedal stroke. The 100 mm air fork takes the edge off roots and rocky fire roads.\n\nWith a wide-range 1x11 drivetrain and confidence-inspiring disc brakes, the Summit is an easy recommendation for newer riders or anyone who wants a low-maintenance second bike for gravel and green trails.",
    material: "Aluminium",
    wheelSize: "29\"",
    gearCount: 11,
    brakeType: "Hydraulic disc",
    suspensionType: "Hardtail (100 mm fork)",
    weight: 13.2,
    tags: ["entry", "hardtail", "29er"],
    sizes: ["S", "M", "L"],
    colors: [
      { name: "Sand", hex: "#C7B299" },
      { name: "Midnight", hex: "#1F2937" },
    ],
    stockPattern: [10, 7, 4],
  },
  {
    name: "AeroVolt R7",
    slug: "aerovolt-r7",
    category: "road-bikes",
    brand: "Firefox",
    price: 84999,
    compareAtPrice: 94999,
    shortDescription: "A fast, aero-tuned road machine for group rides and personal bests.",
    description:
      "AeroVolt R7 is shaped in the wind tunnel and refined on real roads. Tube profiles, a tucked rear wheel and fully internal cable routing reduce drag without making the bike nervous or harsh.\n\nThe carbon frame is stiff where it matters and compliant over rough tarmac, while the 2x11 drivetrain gives you the range for rolling terrain and long climbs. Race-day speed, every-day usability.",
    material: "Carbon",
    wheelSize: "700c",
    gearCount: 22,
    brakeType: "Hydraulic disc",
    suspensionType: "Rigid",
    weight: 8.4,
    flags: { featured: true, bestseller: true },
    tags: ["aero", "road", "carbon"],
    sizes: ["50", "53", "56", "58"],
    colors: [
      { name: "Deep Navy", hex: "#1E2A4A" },
      { name: "Stealth Black", hex: "#111315" },
    ],
    stockPattern: [3, 5, 2, 0],
  },
  {
    name: "Tempo AL 3",
    slug: "tempo-al-3",
    category: "road-bikes",
    brand: "Northline",
    price: 39999,
    shortDescription: "Aluminium endurance geometry that makes long rides feel easy.",
    description:
      "Tempo AL 3 is built around a light aluminium frame with a slightly taller stack and shorter reach, so you can stay comfortable deep into a long ride without giving up road-bike efficiency.\n\nClearance for 32 mm tyres means you can run wider rubber for rough roads or light gravel, and the reliable 2x9 drivetrain keeps maintenance straightforward. A versatile first road bike or a dependable winter trainer.",
    material: "Aluminium",
    wheelSize: "700c",
    gearCount: 18,
    brakeType: "Mechanical disc",
    suspensionType: "Rigid",
    weight: 9.8,
    tags: ["endurance", "road", "aluminium"],
    sizes: ["50", "53", "56"],
    colors: [{ name: "Ivory", hex: "#EDE7D9" }],
    stockPattern: [6, 8, 3],
  },
  {
    name: "Coastline Endurance",
    slug: "coastline-endurance",
    category: "road-bikes",
    brand: "Firefox",
    price: 112000,
    compareAtPrice: 125000,
    shortDescription: "A premium carbon endurance bike for all-day distance and comfort.",
    description:
      "Coastline is our most comfortable performance bike. The carbon lay-up is tuned to filter road buzz, and the endurance fit keeps your hands and back fresh over century rides.\n\nHydraulic disc brakes provide dependable stopping in changing weather, and hidden mudguard mounts make it a genuine all-season companion. If your idea of a perfect Sunday is leaving before sunrise and returning after lunch, this is your bike.",
    material: "Carbon",
    wheelSize: "700c",
    gearCount: 22,
    brakeType: "Hydraulic disc",
    suspensionType: "Rigid",
    weight: 8.9,
    flags: { newArrival: true },
    tags: ["endurance", "carbon", "premium"],
    sizes: ["52", "54", "56", "58"],
    colors: [{ name: "Olive", hex: "#5A6247" }],
    stockPattern: [2, 3, 2, 1],
  },
  {
    name: "MetroCross 5",
    slug: "metrocross-5",
    category: "hybrid-bikes",
    brand: "Phoenix",
    price: 31999,
    compareAtPrice: 35999,
    shortDescription: "The weekday commuter that is happy on weekend gravel paths.",
    description:
      "MetroCross 5 is the bike we recommend most often to people who want one bicycle for everything. Fast-rolling 700c wheels, a comfortable flat bar and a suspension fork that smooths broken city surfaces make daily rides effortless.\n\nRack and mudguard mounts are standard, disc brakes work in the wet, and the 2x9 drivetrain covers steep bridges and open roads alike. Sample specification shown for development.",
    material: "Aluminium",
    wheelSize: "700c",
    gearCount: 18,
    brakeType: "Hydraulic disc",
    suspensionType: "Hardtail (63 mm fork)",
    weight: 12.4,
    flags: { bestseller: true },
    tags: ["commute", "hybrid", "fitness"],
    sizes: ["S", "M", "L"],
    colors: [
      { name: "Olive Drab", hex: "#6B705C" },
      { name: "Chalk", hex: "#D9D6CC" },
    ],
    stockPattern: [9, 12, 5],
  },
  {
    name: "UrbanPulse",
    slug: "urbanpulse",
    category: "hybrid-bikes",
    brand: "Urbanix",
    price: 24999,
    shortDescription: "Light, quick and simple — a fitness hybrid for short daily rides.",
    description:
      "UrbanPulse keeps things light and uncomplicated. The rigid fork and fast tyres make it feel eager, while upright geometry keeps your head up in traffic.\n\nA 1x8 drivetrain is easy to live with, and the frame accepts a rear rack for light shopping runs. A great choice for riders who want a simple, low-maintenance bicycle for getting around town.",
    material: "Aluminium",
    wheelSize: "700c",
    gearCount: 8,
    brakeType: "Mechanical disc",
    suspensionType: "Rigid",
    weight: 11.3,
    tags: ["fitness", "commute", "lightweight"],
    sizes: ["S", "M", "L"],
    colors: [{ name: "Signal Orange", hex: "#C8552F" }],
    stockPattern: [7, 6, 2],
  },
  {
    name: "Trailway X",
    slug: "trailway-x",
    category: "hybrid-bikes",
    brand: "Northline",
    price: 27499,
    compareAtPrice: 29999,
    shortDescription: "A rugged hybrid with mountain-bike DNA for mixed surfaces.",
    description:
      "Trailway X sits between a hybrid and a mountain bike. Wider 42 mm tyres and a 100 mm suspension fork give it grip and comfort on gravel, towpaths and potholed streets.\n\nThe 3x8 drivetrain offers a very wide gear range for loaded commuting, and the frame is rated for a child seat or touring rack. Dependable, versatile and ready for the long way home.",
    material: "Aluminium",
    wheelSize: "700c",
    gearCount: 24,
    brakeType: "Mechanical disc",
    suspensionType: "Hardtail (100 mm fork)",
    weight: 13.1,
    tags: ["gravel", "commute", "touring"],
    sizes: ["M", "L", "XL"],
    colors: [{ name: "Storm Grey", hex: "#5C6670" }],
    stockPattern: [5, 3, 1],
  },
  {
    name: "Willow Step-Through",
    slug: "willow-step-through",
    category: "city-bikes",
    brand: "Phoenix",
    price: 22999,
    compareAtPrice: 26999,
    shortDescription: "An elegant step-through city bike with a relaxed, upright ride.",
    description:
      "Willow makes everyday journeys feel a little more considered. The step-through frame is easy to mount in a skirt or workwear, and the upright position keeps you visible and comfortable in traffic.\n\nFull mudguards, a chain guard and a rear rack are fitted as standard, so the bike is ready for groceries, commutes and rainy days without extra purchases. A calm, quiet city companion.",
    material: "Steel",
    wheelSize: "700c",
    gearCount: 7,
    brakeType: "V-brake",
    suspensionType: "Rigid",
    weight: 14.2,
    flags: { featured: true },
    tags: ["city", "step-through", "commute"],
    sizes: ["One size"],
    colors: [
      { name: "Cream", hex: "#E7DCC4" },
      { name: "Sage", hex: "#9AA88C" },
    ],
    stockPattern: [6, 4],
  },
  {
    name: "Commuter One",
    slug: "commuter-one",
    category: "city-bikes",
    brand: "Urbanix",
    price: 18999,
    shortDescription: "A no-fuss city bike built for daily errands and short trips.",
    description:
      "Commuter One is deliberately simple: a durable steel frame, seven wide-ranging gears and a comfortable saddle. It is the bicycle you can leave outside the cafe without losing sleep.\n\nMudguard and rack mounts are ready for extras, and the swept-back bar gives you a natural, heads-up riding position. Practical transport at a friendly price.",
    material: "Steel",
    wheelSize: "700c",
    gearCount: 7,
    brakeType: "V-brake",
    suspensionType: "Rigid",
    weight: 13.9,
    tags: ["city", "budget", "commute"],
    sizes: ["M", "L"],
    colors: [{ name: "Bottle Green", hex: "#39554A" }],
    stockPattern: [8, 6],
  },
  {
    name: "Nightowl City",
    slug: "nightowl-city",
    category: "city-bikes",
    brand: "Urbanix",
    price: 21499,
    shortDescription: "A city bike with integrated lighting for late commutes.",
    description:
      "Nightowl is designed for people who ride after dark. A hub-powered front and rear light set runs whenever the wheels turn, so you never need to remember a charge.\n\nThe aluminium frame keeps weight down, while full fenders and a rear rack make it a true utility bike. Reflective graphics add visibility from the side, where most collisions happen.",
    material: "Aluminium",
    wheelSize: "700c",
    gearCount: 8,
    brakeType: "Hydraulic disc",
    suspensionType: "Rigid",
    weight: 12.8,
    flags: { newArrival: true },
    tags: ["city", "lights", "safety"],
    sizes: ["S", "M", "L"],
    colors: [{ name: "Ink Blue", hex: "#243447" }],
    stockPattern: [4, 5, 0],
  },
  {
    name: "Sprout 16",
    slug: "sprout-16",
    category: "kids-bikes",
    brand: "Phoenix",
    price: 8499,
    compareAtPrice: 9999,
    shortDescription: "A light, safe first bicycle for riders aged 4–6.",
    description:
      "Sprout 16 is built around a lightweight aluminium frame so small riders can handle it confidently. A low standover height makes stopping easy, and the single-speed drivetrain keeps attention on balance and fun.\n\nFull chain guard, soft-touch grips and a child-specific saddle are fitted as standard. Training wheels are included for the first few rides and remove with a single bolt.",
    material: "Aluminium",
    wheelSize: "16\"",
    gearCount: 1,
    brakeType: "Caliper + coaster",
    suspensionType: "Rigid",
    weight: 7.4,
    tags: ["kids", "first-bike", "ages-4-6"],
    sizes: ["16\""],
    colors: [
      { name: "Coral", hex: "#E4674B" },
      { name: "Sky", hex: "#6FA8C9" },
    ],
    stockPattern: [12, 9],
  },
  {
    name: "Junior Trail 20",
    slug: "junior-trail-20",
    category: "kids-bikes",
    brand: "Phoenix",
    price: 12999,
    shortDescription: "A proper trail-ready kids bike with gears and suspension.",
    description:
      "Junior Trail 20 gives growing riders real capability. A short-travel suspension fork and wide 20-inch tyres handle park paths and family trail rides, while seven gears open up longer routes.\n\nChild-reach brake levers and a narrow handlebar keep control in smaller hands. Built to be handed down and ridden hard.",
    material: "Aluminium",
    wheelSize: "20\"",
    gearCount: 7,
    brakeType: "Mechanical disc",
    suspensionType: "Hardtail (50 mm fork)",
    weight: 9.1,
    tags: ["kids", "trail", "ages-6-9"],
    sizes: ["20\""],
    colors: [{ name: "Acid Lime", hex: "#B6D34A" }],
    stockPattern: [7, 5],
  },
  {
    name: "Zoom 24",
    slug: "zoom-24",
    category: "kids-bikes",
    brand: "Northline",
    price: 15499,
    compareAtPrice: 17499,
    shortDescription: "A lightweight 24-inch bike for confident young riders.",
    description:
      "Zoom 24 is the natural next step before an adult bicycle. The 24-inch wheels roll easily over kerbs and paths, and the 1x9 drivetrain is simple to understand but capable on hills.\n\nHydraulic disc brakes give dependable stopping power in all weather. A great choice for school commutes and weekend adventures with the family.",
    material: "Aluminium",
    wheelSize: "24\"",
    gearCount: 9,
    brakeType: "Hydraulic disc",
    suspensionType: "Hardtail (63 mm fork)",
    weight: 10.4,
    tags: ["kids", "ages-9-12", "gears"],
    sizes: ["24\""],
    colors: [{ name: "Electric Blue", hex: "#2B6CB0" }],
    stockPattern: [5, 2],
  },
  {
    name: "Volt City E1",
    slug: "volt-city-e1",
    category: "electric-bikes",
    brand: "Phoenix",
    price: 79999,
    compareAtPrice: 89999,
    shortDescription: "A smooth city e-bike with a quiet mid-drive motor and long range.",
    description:
      "Volt City E1 makes hills and headwinds disappear. A 250 W mid-drive motor delivers natural-feeling assistance up to 25 km/h, and the integrated 504 Wh battery is good for up to 90 km in eco mode.\n\nA low-step frame, wide comfort tyres, integrated lights and full fenders make it a genuine car replacement for city trips. Sample specification shown for development — battery range depends on load, terrain and assistance level.",
    material: "Aluminium",
    wheelSize: "700c",
    gearCount: 9,
    brakeType: "Hydraulic disc",
    suspensionType: "Hardtail (63 mm fork)",
    weight: 23.5,
    flags: { featured: true, bestseller: true, newArrival: true },
    tags: ["electric", "city", "commute"],
    sizes: ["S", "M", "L"],
    colors: [{ name: "Charcoal", hex: "#3A3F42" }],
    stockPattern: [3, 4, 1],
  },
  {
    name: "Ridge E-MTB",
    slug: "ridge-e-mtb",
    category: "electric-bikes",
    brand: "Firefox",
    price: 129000,
    shortDescription: "A full-power electric mountain bike for big climbs and bigger descents.",
    description:
      "Ridge E-MTB pairs a 250 W mid-drive motor with a 630 Wh battery and trail-tuned suspension, so you can climb twice as much in the same afternoon. The motor cuts out at 25 km/h and delivers torque smoothly through the drivetrain.\n\nA burly 140 mm fork, four-piston brakes and wide 29-inch tyres keep the ride composed when gravity takes over. Charge, ride, repeat.",
    material: "Aluminium",
    wheelSize: "29\"",
    gearCount: 12,
    brakeType: "Hydraulic disc (4-piston)",
    suspensionType: "Hardtail (140 mm fork)",
    weight: 24.8,
    flags: { newArrival: true },
    tags: ["electric", "mtb", "long-range"],
    sizes: ["M", "L", "XL"],
    colors: [{ name: "Moss", hex: "#4F5D3A" }],
    stockPattern: [2, 3, 1],
  },
  {
    name: "Glide Step E",
    slug: "glide-step-e",
    category: "electric-bikes",
    brand: "Vela",
    price: 69999,
    compareAtPrice: 74999,
    shortDescription: "A relaxed step-through e-bike for effortless everyday trips.",
    description:
      "Glide Step E is designed around comfort and ease. The step-through frame, swept-back handlebar and plush saddle make every trip feel unhurried, while the rear-hub motor helps you arrive fresh.\n\nThe removable battery charges from any wall socket, and the integrated rear rack is rated for panniers or a child seat. A quiet, practical partner for daily life.",
    material: "Aluminium",
    wheelSize: "700c",
    gearCount: 7,
    brakeType: "Hydraulic disc",
    suspensionType: "Rigid",
    weight: 22.1,
    tags: ["electric", "step-through", "comfort"],
    sizes: ["One size"],
    colors: [{ name: "Warm White", hex: "#E9E2D2" }],
    stockPattern: [5, 3],
  },
  {
    name: "Specialized Rockhopper Comp 29",
    slug: "specialized-rockhopper-comp-29",
    category: "mountain-bikes",
    brand: "Specialized",
    price: 74999,
    compareAtPrice: 82999,
    shortDescription: "Confidence-inspiring 29er trail hardtail with hydraulic disc brakes and 1x drivetrain.",
    description:
      "Built around a lightweight A1 Alloy frame with modern trail geometry, the Rockhopper Comp 29 delivers nimble handling on climbs and stability on descents.",
    material: "Aluminium",
    wheelSize: "29\"",
    gearCount: 10,
    brakeType: "Hydraulic disc",
    suspensionType: "Hardtail (100 mm fork)",
    weight: 13.4,
    flags: { featured: true },
    tags: ["mtb", "trail", "29er", "specialized"],
    sizes: ["S", "M", "L", "XL"],
    colors: [{ name: "Satin Slate", hex: "#334155" }],
    stockPattern: [3, 5, 4, 2],
  },
  {
    name: "Kittoo Balance Runner 12",
    slug: "kittoo-balance-runner-12",
    category: "kids-bikes",
    brand: "Kittoo",
    price: 5499,
    compareAtPrice: 6499,
    shortDescription: "Lightweight Indian-made balance bike for toddlers learning coordination and balance.",
    description:
      "Kittoo Balance Runner 12 helps young riders build balance naturally before ever touching pedals. Features puncture-proof EVA tyres and an adjustable saddle.",
    material: "Aluminium",
    wheelSize: "12\"",
    gearCount: 1,
    brakeType: "Foot stop",
    suspensionType: "Rigid",
    weight: 3.4,
    flags: { bestseller: true },
    tags: ["kids", "balance", "kittoo"],
    sizes: ["One size"],
    colors: [{ name: "Racing Red", hex: "#DC2626" }],
    stockPattern: [12, 8],
  },
  {
    name: "Shimano 105 R7100 Rear Derailleur",
    slug: "shimano-105-r7100-rear-derailleur",
    category: "components",
    brand: "Shimano",
    price: 6899,
    compareAtPrice: 7699,
    shortDescription: "Crisp 12-speed mechanical rear derailleur with Shadow RD low-profile design.",
    description:
      "Genuine Shimano 105 RD-R7100 12-speed rear derailleur engineered for silent, accurate shifting across wide-range road cassettes.",
    material: "Alloy",
    wheelSize: "Universal",
    gearCount: 12,
    brakeType: "N/A",
    suspensionType: "N/A",
    weight: 0.25,
    flags: { bestseller: true },
    tags: ["components", "drivetrain", "derailleur", "shimano"],
    sizes: ["Medium Cage"],
    colors: [{ name: "Anodized Black", hex: "#111827" }],
    stockPattern: [15],
  },
  {
    name: "SRAM Rival AXS Power Crankset",
    slug: "sram-rival-axs-power-crankset",
    category: "components",
    brand: "SRAM",
    price: 28999,
    shortDescription: "12-speed DUB crankset with integrated spindle-based power measurement.",
    description:
      "Lightweight aluminium crankarms paired with direct-mount X-Range chainrings and reliable ANT+/BLE power meter accuracy.",
    material: "Aluminium",
    wheelSize: "Universal",
    gearCount: 12,
    brakeType: "N/A",
    suspensionType: "N/A",
    weight: 0.85,
    flags: { newArrival: true },
    tags: ["components", "drivetrain", "crankset", "sram"],
    sizes: ["170mm", "172.5mm"],
    colors: [{ name: "Carbon Black", hex: "#18181B" }],
    stockPattern: [6, 5],
  },
  {
    name: "Shimano PD-M520 Clipless Pedals",
    slug: "shimano-pd-m520-clipless-pedals",
    category: "components",
    brand: "Shimano",
    price: 3999,
    compareAtPrice: 4599,
    shortDescription: "Durable dual-sided SPD clipless pedals for gravel, MTB, and commuter rides.",
    description:
      "The benchmark SPD pedal with mud-shedding open binding, adjustable entry/release tension, and sealed chrome-moly spindle.",
    material: "Alloy",
    wheelSize: "Universal",
    gearCount: 0,
    brakeType: "N/A",
    suspensionType: "N/A",
    weight: 0.38,
    tags: ["components", "pedal", "pedals", "shimano"],
    sizes: ["One size"],
    colors: [{ name: "Matte Black", hex: "#111827" }],
    stockPattern: [20],
  },
  {
    name: "Maxxis Minion DHF 29x2.5 Tyre",
    slug: "maxxis-minion-dhf-29-tyre",
    category: "components",
    brand: "Maxxis",
    price: 4499,
    shortDescription: "Tubeless-ready 3C MaxxTerra trail tyre with unmatched cornering bite.",
    description:
      "Ramped directional tread blocks roll fast on straightaways while channel-cut side knobs hold hard lines through loose corners.",
    material: "Rubber / Kevlar",
    wheelSize: "29\"",
    gearCount: 0,
    brakeType: "N/A",
    suspensionType: "N/A",
    weight: 0.98,
    tags: ["components", "tyre", "tire", "wheelset", "maxxis"],
    sizes: ["29x2.5 WT"],
    colors: [{ name: "Black", hex: "#0F172A" }],
    stockPattern: [18],
  },
  {
    name: "Hunt 34 Aero Wide Wheelset",
    slug: "hunt-34-aero-wide-wheelset",
    category: "components",
    brand: "Firefox",
    price: 42999,
    compareAtPrice: 46999,
    shortDescription: "Tubeless-ready 34 mm deep alloy disc wheelset built for speed and durability.",
    description:
      "Wind-tunnel shaped 34 mm alloy rims with 20 mm internal width, Pillar bladed spokes, and fast-engaging 48T hubs.",
    material: "Aluminium",
    wheelSize: "700c",
    gearCount: 0,
    brakeType: "Centerlock Disc",
    suspensionType: "N/A",
    weight: 1.56,
    flags: { featured: true },
    tags: ["components", "wheelset", "wheels", "brake"],
    sizes: ["700c"],
    colors: [{ name: "Stealth Black", hex: "#09090B" }],
    stockPattern: [5],
  },
  {
    name: "Lezyne Macro Drive 1400+ Light",
    slug: "lezyne-macro-drive-1400-light",
    category: "accessories",
    brand: "Lezyne",
    price: 6499,
    compareAtPrice: 7299,
    shortDescription: "CNC-machined 1400-lumen USB-C rechargeable front light for night & dawn rides.",
    description:
      "Tri-Focus optics deliver a bright center spot and wide peripheral beam with up to 300 hours runtime in Femto mode and IPX7 waterproofing.",
    material: "CNC Aluminium",
    wheelSize: "Universal",
    gearCount: 0,
    brakeType: "N/A",
    suspensionType: "N/A",
    weight: 0.23,
    flags: { bestseller: true },
    tags: ["accessories", "light", "lights", "lezyne"],
    sizes: ["One size"],
    colors: [{ name: "Satin Black", hex: "#111827" }],
    stockPattern: [14],
  },
  {
    name: "Muc-Off Bio Drivetrain Care Kit",
    slug: "muc-off-bio-drivetrain-care-kit",
    category: "accessories",
    brand: "Muc-Off",
    price: 2499,
    shortDescription: "Biodegradable chain cleaner, dry lube, and claw brush kit for quiet shifting.",
    description:
      "Everything needed to degrease, wash, and lubricate your chain and cassette at home without harsh solvents.",
    material: "Liquid / Polymer",
    wheelSize: "Universal",
    gearCount: 0,
    brakeType: "N/A",
    suspensionType: "N/A",
    weight: 0.75,
    tags: ["accessories", "care", "tools", "pump", "bottle", "lock", "rack", "bag", "mudguard"],
    sizes: ["Standard Kit"],
    colors: [{ name: "Pink / Black", hex: "#DB2777" }],
    stockPattern: [22],
  },
  {
    name: "Apace Pro Aero Cycling Jersey",
    slug: "apace-pro-aero-cycling-jersey",
    category: "apparel",
    brand: "Apace",
    price: 3499,
    compareAtPrice: 3999,
    shortDescription: "Breathable Indian-made performance cycling jersey with 3 rear cargo pockets.",
    description:
      "Engineered for hot Indian mornings with lightweight moisture-wicking micro-mesh panels, raw-cut sleeves, and reflective rear trim.",
    material: "Technical Polyester",
    wheelSize: "Universal",
    gearCount: 0,
    brakeType: "N/A",
    suspensionType: "N/A",
    weight: 0.14,
    flags: { newArrival: true },
    tags: ["apparel", "jersey", "clothing", "apace"],
    sizes: ["S", "M", "L", "XL"],
    colors: [{ name: "Cobalt Blue", hex: "#1D4ED8" }],
    stockPattern: [8, 10, 9, 5],
  },
  {
    name: "Gambitt Endurance Bib Shorts",
    slug: "gambitt-endurance-bib-shorts",
    category: "apparel",
    brand: "Gambitt",
    price: 4299,
    shortDescription: "High-density multi-layer chamois bib shorts built for 100 km+ saddle comfort.",
    description:
      "Designed by Indian endurance cyclists with compressive 4-way stretch fabric, seamless mesh straps, and silicone leg grippers.",
    material: "Lycra / Mesh",
    wheelSize: "Universal",
    gearCount: 0,
    brakeType: "N/A",
    suspensionType: "N/A",
    weight: 0.19,
    tags: ["apparel", "shorts", "bibs", "gambitt"],
    sizes: ["S", "M", "L", "XL"],
    colors: [{ name: "Jet Black", hex: "#0B0F0E" }],
    stockPattern: [6, 9, 7, 4],
  },
  {
    name: "Giro Agilis MIPS Road Helmet",
    slug: "giro-agilis-mips-helmet",
    category: "apparel",
    brand: "Giro",
    price: 8999,
    compareAtPrice: 9999,
    shortDescription: "Deep-coverage road & gravel helmet with integrated MIPS brain protection.",
    description:
      "32 Wind Tunnel vents, Roc Loc 5.5 MIPS fit system, and CoolFit padding keep you cool and protected on every ride.",
    material: "In-Mold Polycarbonate",
    wheelSize: "Universal",
    gearCount: 0,
    brakeType: "N/A",
    suspensionType: "N/A",
    weight: 0.28,
    flags: { bestseller: true },
    tags: ["apparel", "helmet", "helmets", "giro", "shoes", "sunglasses", "gloves"],
    sizes: ["S", "M", "L"],
    colors: [{ name: "Matte White", hex: "#F8FAFC" }],
    stockPattern: [7, 11, 6],
  },
  {
    name: "Wahoo KICKR Core Smart Trainer",
    slug: "wahoo-kickr-core-smart-trainer",
    category: "training-electronics",
    brand: "Wahoo",
    price: 79999,
    compareAtPrice: 85999,
    shortDescription: "Direct-drive smart indoor trainer with realistic flywheel feel and Zwift compatibility.",
    description:
      "Train indoors year-round with accurate +/-2% power measurement, quiet belt-drive operation, and ANT+ / Bluetooth FE-C connectivity.",
    material: "Steel",
    wheelSize: "Universal",
    gearCount: 0,
    brakeType: "N/A",
    suspensionType: "N/A",
    weight: 18.1,
    flags: { featured: true },
    tags: ["trainer", "trainers", "computer", "wahoo"],
    sizes: ["One size"],
    colors: [{ name: "Matte Black", hex: "#111827" }],
    stockPattern: [5],
  },
  {
    name: "Unived Elite Endurance Gel (Box of 15)",
    slug: "unived-elite-endurance-gel",
    category: "nutrition",
    brand: "Unived",
    price: 1799,
    shortDescription: "100% vegan 2:1 glucose-fructose energy gel with electrolytes for long rides.",
    description:
      "Clean, stomach-friendly Indian sports nutrition delivering 100 kcal and 335 mg electrolytes per sachet without artificial thickeners.",
    material: "Nutrition",
    wheelSize: "Universal",
    gearCount: 0,
    brakeType: "N/A",
    suspensionType: "N/A",
    weight: 0.55,
    tags: ["nutrition", "gel", "unived", "sunscreen"],
    sizes: ["Box of 15"],
    colors: [{ name: "Citrus Berry", hex: "#EA580C" }],
    stockPattern: [30],
  },
  {
    name: "Fast&Up Reload Hydration Tube (20 Tabs)",
    slug: "fast-and-up-reload-hydration",
    category: "nutrition",
    brand: "Fast&Up",
    price: 499,
    compareAtPrice: 599,
    shortDescription: "Effervescent hypotonic electrolyte & vitamin C tablets for instant hydration.",
    description:
      "Drop one tablet in 500 ml of water to replenish sodium, potassium, magnesium, and antioxidants during humid Indian rides.",
    material: "Nutrition",
    wheelSize: "Universal",
    gearCount: 0,
    brakeType: "N/A",
    suspensionType: "N/A",
    weight: 0.12,
    tags: ["nutrition", "hydration", "bottle", "fast&up"],
    sizes: ["20 Tablets"],
    colors: [{ name: "Berry", hex: "#BE123C" }],
    stockPattern: [45],
  },
  {
    name: "Trek Domane AL 3 Disc",
    slug: "trek-domane-al-3-disc",
    category: "road-bikes",
    brand: "Trek",
    price: 92999,
    compareAtPrice: 99999,
    shortDescription: "Endurance alloy road bicycle built for smooth, fast long-distance Indian highway rides.",
    description:
      "Trek Domane AL 3 Disc pairs an Alpha Aluminium frame with a carbon fork and endurance geometry that keeps you comfortable over long kilometres. Clearance for wider tyres and reliable disc brakes make it ready for varied road surfaces.",
    material: "Aluminium",
    wheelSize: "700c",
    gearCount: 18,
    brakeType: "Mechanical disc",
    suspensionType: "Rigid (carbon fork)",
    weight: 10.3,
    flags: { featured: true, bestseller: true },
    tags: ["road", "endurance", "trek"],
    sizes: ["52", "54", "56", "58"],
    colors: [{ name: "Crimson", hex: "#B91C1C" }],
    stockPattern: [4, 6, 4, 2],
  },
];

const categories = [
  {
    name: "Mountain Bikes",
    slug: "mountain-bikes",
    description: "Trail, enduro and hardtail bicycles built for off-road adventure.",
    image: "/images/categories/mountain.jpg",
    sortOrder: 1,
  },
  {
    name: "Road Bikes",
    slug: "road-bikes",
    description: "Light, fast road machines for training, commuting and long-distance rides.",
    image: "/images/categories/road.jpg",
    sortOrder: 2,
  },
  {
    name: "Hybrid Bikes",
    slug: "hybrid-bikes",
    description: "Versatile do-everything bikes for city streets, paths and light gravel.",
    image: "/images/categories/hybrid.jpg",
    sortOrder: 3,
  },
  {
    name: "City Bikes",
    slug: "city-bikes",
    description: "Comfortable, practical urban bicycles with racks, guards and upright geometry.",
    image: "/images/categories/city.jpg",
    sortOrder: 4,
  },
  {
    name: "Kids' Bikes",
    slug: "kids-bikes",
    description: "Safe, lightweight bicycles sized for young riders from first balance to school runs.",
    image: "/images/categories/kids.jpg",
    sortOrder: 5,
  },
  {
    name: "Electric Bikes",
    slug: "electric-bikes",
    description: "Pedal-assisted bicycles for longer commutes, hills and effortless weekends.",
    image: "/images/categories/electric.jpg",
    sortOrder: 6,
  },
  {
    name: "Components",
    slug: "components",
    description: "Drivetrains, wheelsets, tyres, pedals and brakes for upgrades and repairs.",
    image: "/images/home/cat-drivetrain.jpg",
    sortOrder: 7,
  },
  {
    name: "Accessories",
    slug: "accessories",
    description: "Lights, pumps, locks, hydration bottles and workshop care essentials.",
    image: "/images/home/cat-lights.jpg",
    sortOrder: 8,
  },
  {
    name: "Apparel",
    slug: "apparel",
    description: "Jerseys, bib shorts, helmets, shoes and eyewear for every weather.",
    image: "/images/home/cat-apparel.jpg",
    sortOrder: 9,
  },
  {
    name: "Training & Electronics",
    slug: "training-electronics",
    description: "Smart indoor trainers and GPS cyclocomputers.",
    image: "/images/home/cat-trainers.jpg",
    sortOrder: 10,
  },
  {
    name: "Nutrition",
    slug: "nutrition",
    description: "Endurance gels, hydration tablets and ride fuel.",
    image: "/images/home/cat-nutrition.webp",
    sortOrder: 11,
  },
];

function productImages(slug: string, category: string) {
  const map: Record<string, string[]> = {
    "mountain-bikes": [IMG.mountain, IMG.detail, IMG.hero],
    "road-bikes": [IMG.road, IMG.detail, IMG.workshop],
    "hybrid-bikes": [IMG.hybrid, IMG.detail, IMG.city_life],
    "city-bikes": [IMG.city, IMG.detail, IMG.city_life],
    "kids-bikes": [IMG.kids, IMG.detail, IMG.city_life],
    "electric-bikes": [IMG.electric, IMG.detail, IMG.city_life],
    "components": ["/images/home/cat-drivetrain.jpg", IMG.detail],
    "accessories": ["/images/home/cat-lights.jpg", IMG.city_life],
    "apparel": ["/images/home/cat-apparel.jpg", "/images/home/cat-helmets.jpg"],
    "training-electronics": ["/images/home/cat-trainers.jpg", "/images/home/cat-computers.jpg"],
    "nutrition": ["/images/home/cat-nutrition.webp", "/images/home/cat-hydration.jpg"],
  };
  return (map[category] ?? [IMG.city]).map((url, i) => ({
    imageUrl: url,
    altText: `${slug.replace(/-/g, " ")} — view ${i + 1}`,
    displayOrder: i,
  }));
}

async function reset() {
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE
      "audit_logs", "order_events", "payments", "order_items", "reviews", "orders",
      "cart_items", "carts", "wishlist_items", "wishlists",
      "inventory_movements", "inventory", "product_images", "product_variants", "products",
      "categories", "addresses", "refresh_tokens", "password_reset_tokens",
      "contact_messages", "newsletter_subscriptions", "coupons", "store_settings", "users"
    RESTART IDENTITY CASCADE;
  `);
}

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.FORCE_SEED !== "1") {
    throw new Error("Refusing to seed a production database. Set FORCE_SEED=1 to override.");
  }

  if (process.env.FORCE_RESET_SEED === "1") {
    console.log("FORCE_RESET_SEED=1 set — clearing existing development data…");
    await reset();
  }

  const password = await bcrypt.hash("Customer@12345", 12);
  const adminPassword = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD || "Admin@12345", 12);

  console.log("Upserting users…");
  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@maharajacycles.local";
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: "Maharaja Store Admin",
      email: adminEmail,
      passwordHash: adminPassword,
      role: "ADMIN",
      emailVerified: true,
      phone: "+91 99423 44299",
    },
  });

  const demo = await prisma.user.upsert({
    where: { email: "demo@maharajacycles.local" },
    update: {},
    create: {
      name: "Sample Rider",
      email: "demo@maharajacycles.local",
      passwordHash: password,
      role: "CUSTOMER",
      emailVerified: true,
      phone: "+91 99423 00002",
      cart: { create: {} },
      wishlist: { create: {} },
      addresses: {
        create: [
          {
            label: "Home",
            fullName: "Sample Rider",
            phone: "+91 99423 00002",
            addressLine1: "24 New Scheme Road",
            addressLine2: "Near Bus Stand",
            city: "Pollachi",
            state: "Tamil Nadu",
            postalCode: "642001",
            country: "India",
            isDefault: true,
          },
        ],
      },
    },
  });

  const reviewers = await Promise.all(
    [
      "Karthik Raja",
      "Priya Sundar",
      "Arjun Kumar",
      "Divya Krishnan",
    ].map((name, index) =>
      prisma.user.upsert({
        where: { email: `reviewer${index + 1}@example.dev` },
        update: {},
        create: {
          name,
          email: `reviewer${index + 1}@example.dev`,
          passwordHash: password,
          role: "CUSTOMER",
          emailVerified: true,
          cart: { create: {} },
          wishlist: { create: {} },
        },
      }),
    ),
  );

  console.log("Upserting categories…");
  const categoryMap = new Map<string, string>();
  for (const category of categories) {
    const upserted = await prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name, description: category.description, image: category.image, sortOrder: category.sortOrder },
      create: category,
    });
    categoryMap.set(category.slug, upserted.id);
  }

  console.log("Upserting products…");
  const productRecords: { id: string; slug: string; variants: { id: string; stock: number }[] }[] = [];

  for (let index = 0; index < products.length; index += 1) {
    const seed = products[index];
    const categoryId = categoryMap.get(seed.category)!;
    const colorOptions = seed.colors;
    const stockPattern = seed.stockPattern ?? [6, 4, 3];
    const variantSeeds: { size: string; color: { name: string; hex: string }; stock: number }[] = [];
    seed.sizes.forEach((size, sizeIndex) => {
      const color = colorOptions[sizeIndex % colorOptions.length];
      variantSeeds.push({ size, color, stock: stockPattern[sizeIndex % stockPattern.length] });
      if (sizeIndex === 1 && colorOptions.length > 1) {
        variantSeeds.push({ size, color: colorOptions[(sizeIndex + 1) % colorOptions.length], stock: 2 });
      }
    });

    const hsnCode = seed.hsnCode || (seed.category === "electric-bikes" ? "871160" : "87120010");
    const gstRate = seed.gstRate ?? 5;

    const existingProduct = await prisma.product.findUnique({
      where: { slug: seed.slug },
      include: { variants: { include: { inventory: true } } },
    });

    if (existingProduct) {
      await prisma.product.update({
        where: { id: existingProduct.id },
        data: { brand: seed.brand, hsnCode, gstRate: new Prisma.Decimal(gstRate) },
      });
      productRecords.push({
        id: existingProduct.id,
        slug: existingProduct.slug,
        variants: existingProduct.variants.map((v) => ({
          id: v.id,
          stock: v.inventory?.quantity ?? 0,
        })),
      });
      continue;
    }

    const product = await prisma.product.create({
      data: {
        name: seed.name,
        slug: seed.slug,
        description: seed.description,
        shortDescription: seed.shortDescription,
        brand: seed.brand,
        categoryId,
        price: new Prisma.Decimal(seed.price),
        compareAtPrice: seed.compareAtPrice ? new Prisma.Decimal(seed.compareAtPrice) : null,
        sku: `MCS-${String(index + 1).padStart(3, "0")}`,
        material: seed.material,
        wheelSize: seed.wheelSize,
        gearCount: seed.gearCount,
        brakeType: seed.brakeType,
        suspensionType: seed.suspensionType,
        weight: new Prisma.Decimal(seed.weight),
        hsnCode,
        gstRate: new Prisma.Decimal(gstRate),
        isActive: true,
        isFeatured: Boolean(seed.flags?.featured),
        isNewArrival: Boolean(seed.flags?.newArrival),
        isBestseller: Boolean(seed.flags?.bestseller),
        tags: seed.tags,
        images: { create: productImages(seed.slug, seed.category) },
      },
    });

    const variants: { id: string; stock: number }[] = [];
    for (let vIndex = 0; vIndex < variantSeeds.length; vIndex += 1) {
      const variantSeed = variantSeeds[vIndex];
      const sku = `MCS-${String(index + 1).padStart(3, "0")}-${variantSeed.size.replace(/[^A-Za-z0-9]/g, "")}-${variantSeed.color.name.slice(0, 3).toUpperCase()}`;
      const variant = await prisma.productVariant.create({
        data: {
          productId: product.id,
          size: variantSeed.size,
          color: variantSeed.color.name,
          colorHex: variantSeed.color.hex,
          sku,
          priceAdjustment: new Prisma.Decimal(0),
          isActive: true,
          inventory: { create: { quantity: variantSeed.stock } },
        },
      });
      if (variantSeed.stock > 0) {
        await prisma.inventoryMovement.create({
          data: {
            variantId: variant.id,
            changeAmount: variantSeed.stock,
            reason: "RESTOCK",
            note: "Sample opening stock",
          },
        });
      }
      variants.push({ id: variant.id, stock: variantSeed.stock });
    }

    productRecords.push({ id: product.id, slug: product.slug, variants });
  }

  console.log("Creating coupons…");
  await prisma.coupon.createMany({
    skipDuplicates: true,
    data: [
      {
        code: "WELCOME10",
        description: "10% off your first order (sample coupon).",
        discountType: "PERCENTAGE",
        discountValue: new Prisma.Decimal(10),
        minimumOrderValue: new Prisma.Decimal(999),
        maximumDiscount: new Prisma.Decimal(1000),
        usageLimit: 500,
        perUserLimit: 1,
        isActive: true,
      },
      {
        code: "RIDE1500",
        description: "₹1,500 off orders above ₹15,000 (sample coupon).",
        discountType: "FIXED",
        discountValue: new Prisma.Decimal(1500),
        minimumOrderValue: new Prisma.Decimal(15000),
        usageLimit: 200,
        perUserLimit: 1,
        isActive: true,
      },
      {
        code: "FREESHIP",
        description: "Free standard shipping on orders above ₹1,499 (sample coupon).",
        discountType: "FIXED",
        discountValue: new Prisma.Decimal(499),
        minimumOrderValue: new Prisma.Decimal(1499),
        usageLimit: null,
        perUserLimit: 1,
        isActive: true,
      },
    ],
  });

  const existingOrdersCount = await prisma.order.count();
  const createdOrders: { id: string; productIds: string[]; daysAgo: number }[] = [];
  if (existingOrdersCount === 0) {
    console.log("Creating sample orders…");
    const orderPlans = [
      { daysAgo: 2, status: "PROCESSING" as const, paid: true, method: "RAZORPAY" as const, picks: [0, 10] },
      { daysAgo: 7, status: "SHIPPED" as const, paid: true, method: "RAZORPAY" as const, picks: [3] },
      { daysAgo: 14, status: "DELIVERED" as const, paid: true, method: "RAZORPAY" as const, picks: [6, 12] },
      { daysAgo: 24, status: "DELIVERED" as const, paid: true, method: "COD" as const, picks: [15] },
      { daysAgo: 40, status: "CANCELLED" as const, paid: false, method: "COD" as const, picks: [1] },
    ];
  let orderCounter = 1;

  for (const plan of orderPlans) {
    const createdAt = new Date(Date.now() - plan.daysAgo * 24 * 60 * 60 * 1000);
    const items: {
      productId: string;
      variantId: string;
      name: string;
      slug: string;
      image: string;
      sku: string;
      variantLabel: string;
      quantity: number;
      unitPrice: number;
    }[] = [];

    for (const pick of plan.picks) {
      const productSeed = products[pick];
      const productRecord = productRecords[pick];
      const variantRecord = productRecord.variants.find((v) => v.stock > 0) ?? productRecord.variants[0];
      const image = productImages(productSeed.slug, productSeed.category)[0].imageUrl;
      items.push({
        productId: productRecord.id,
        variantId: variantRecord.id,
        name: productSeed.name,
        slug: productSeed.slug,
        image,
        sku: `CAD-${String(pick + 1).padStart(3, "0")}`,
        variantLabel: `${productSeed.sizes[0]} · ${productSeed.colors[0].name}`,
        quantity: 1,
        unitPrice: productSeed.price,
      });
    }

    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const shipping = plan.daysAgo === 24 ? 499 : 0;
    const total = subtotal + shipping;
    const orderNumber = `CAD-SAMPLE-${String(orderCounter).padStart(4, "0")}`;
    orderCounter += 1;

    const order = await prisma.order.create({
      data: {
        userId: demo.id,
        orderNumber,
        status: plan.status,
        paymentStatus: plan.paid ? "PAID" : plan.status === "CANCELLED" ? "FAILED" : "PENDING",
        paymentMethod: plan.method,
        subtotal: new Prisma.Decimal(subtotal),
        discount: new Prisma.Decimal(0),
        shippingCharge: new Prisma.Decimal(shipping),
        total: new Prisma.Decimal(total),
        shippingAddressSnapshot: {
          fullName: "Sample Customer",
          phone: "+91 00000 00002",
          addressLine1: "12 Sample Residency, Lane 4",
          addressLine2: "Near Demo Park",
          city: "Pune",
          state: "Maharashtra",
          postalCode: "411001",
          country: "India",
        },
        deliveryMethod: "standard",
        estimatedDeliveryAt: new Date(createdAt.getTime() + 5 * 24 * 60 * 60 * 1000),
        createdAt,
        updatedAt: createdAt,
        confirmedAt: createdAt,
        ...(plan.status === "SHIPPED" ? { shippedAt: new Date(createdAt.getTime() + 3 * 86400000) } : {}),
        ...(plan.status === "DELIVERED" ? { deliveredAt: new Date(createdAt.getTime() + 4 * 86400000) } : {}),
        ...(plan.status === "CANCELLED" ? { cancelledAt: createdAt } : {}),
        items: {
          create: items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            productNameSnapshot: item.name,
            productSlugSnapshot: item.slug,
            imageSnapshot: item.image,
            skuSnapshot: item.sku,
            variantSnapshot: item.variantLabel,
            quantity: item.quantity,
            unitPrice: new Prisma.Decimal(item.unitPrice),
            totalPrice: new Prisma.Decimal(item.unitPrice * item.quantity),
          })),
        },
        events: {
          create: [
            {
              status: plan.status === "CANCELLED" ? "CONFIRMED" : plan.status,
              message:
                plan.status === "CANCELLED"
                  ? "Sample order placed, then cancelled."
                  : `Sample order — ${plan.status.toLowerCase()}.`,
              createdBy: "SYSTEM",
              createdAt,
            },
          ],
        },
        payments: {
          create: {
            provider: plan.method,
            amount: new Prisma.Decimal(total),
            currency: "INR",
            status: plan.paid ? "PAID" : plan.status === "CANCELLED" ? "FAILED" : "PENDING",
            createdAt,
          },
        },
      },
    });

    if (plan.status !== "CANCELLED") {
      for (const item of items) {
        await prisma.inventory.updateMany({
          where: { variantId: item.variantId, quantity: { gte: item.quantity } },
          data: { quantity: { decrement: item.quantity } },
        });
        await prisma.inventoryMovement.create({
          data: {
            variantId: item.variantId,
            changeAmount: -item.quantity,
            reason: "SALE",
            referenceId: order.id,
            note: `Sample order ${orderNumber}`,
          },
        });
      }
    }

    createdOrders.push({
      id: order.id,
      productIds: items.map((i) => i.productId),
      daysAgo: plan.daysAgo,
    });
  }

  console.log("Creating sample reviews…");
  const reviewSamples = [
    { userId: demo.id, productId: productRecords[6].id, rating: 5, title: "Brilliant daily commuter", comment: "Sample review — the bike feels quick and comfortable on my daily ride, and the disc brakes are excellent in rain." },
    { userId: reviewers[0].id, productId: productRecords[0].id, rating: 5, title: "Confident on the trails", comment: "Sample review — stable and playful. The 29er wheels roll over roots with ease." },
    { userId: reviewers[1].id, productId: productRecords[3].id, rating: 4, title: "Fast and smooth", comment: "Sample review — great on long flat roads. I would like slightly wider tyres for rough tarmac." },
    { userId: reviewers[2].id, productId: productRecords[10].id, rating: 5, title: "Beautiful city bike", comment: "Sample review — the step-through frame makes school runs so easy, and the rack is genuinely useful." },
    { userId: reviewers[3].id, productId: productRecords[15].id, rating: 4, title: "Hills feel flat now", comment: "Sample review — the motor assistance is smooth and the battery easily covers my week of commuting." },
  ];

    for (const review of reviewSamples) {
      const deliveredOrder = createdOrders.find(
        (order) =>
          order.daysAgo >= 14 &&
          order.productIds.includes(review.productId),
      );
      await prisma.review.upsert({
        where: { userId_productId: { userId: review.userId, productId: review.productId } },
        update: {},
        create: {
          userId: review.userId,
          productId: review.productId,
          rating: review.rating,
          title: review.title,
          comment: review.comment,
          isVerifiedPurchase: Boolean(deliveredOrder),
          orderId: deliveredOrder?.id ?? null,
          isApproved: true,
        },
      });
    }
  }

  console.log("Upserting wishlist, newsletter and settings…");
  await prisma.wishlistItem.createMany({
    skipDuplicates: true,
    data: [
      { wishlistId: (await prisma.wishlist.findUnique({ where: { userId: demo.id } }))!.id, productId: productRecords[3].id },
      { wishlistId: (await prisma.wishlist.findUnique({ where: { userId: demo.id } }))!.id, productId: productRecords[15].id },
    ],
  });

  await prisma.newsletterSubscription.upsert({
    where: { email: "newsletter@example.dev" },
    update: {},
    create: { email: "newsletter@example.dev" },
  });

  console.log("Upserting store settings…");
  const settingsEntries = [
    { key: "storeName", value: "Maharaja Cycle Stores" },
    { key: "tagline", value: "Ride Further. Ride Better." },
    { key: "supportEmail", value: "" },
    { key: "supportPhone", value: "+91 99423 44299" },
    { key: "address", value: "No. 94/3, Maharaja Complex, Bioscope Road (RR Theatre Road / Udumalai Road), Near City Bakery" },
    { key: "city", value: "Pollachi" },
    { key: "state", value: "Tamil Nadu" },
    { key: "stateCode", value: "33" },
    { key: "postalCode", value: "642001" },
    { key: "country", value: "India" },
    { key: "gstin", value: "33AADPH1991A1ZA" },
    { key: "currency", value: "INR" },
    { key: "codMaxOrderValue", value: "10000" },
    { key: "freeShippingThreshold", value: "1499" },
    { key: "bookingAdvancePercent", value: "20" },
    { key: "announcement", value: "Free Ready-to-Ride Pickup in Pollachi · Free Accessory Shipping Above ₹1,499 · UPI, Cards & No-Cost EMI" },
  ];
  for (const entry of settingsEntries) {
    await prisma.storeSetting.upsert({
      where: { key: entry.key },
      update: { value: entry.value },
      create: entry,
    });
  }

  console.log("\nSeed complete.");
  console.log(`Admin:    ${admin.email} / ${process.env.SEED_ADMIN_PASSWORD || "Admin@12345"}`);
  console.log(`Customer: ${demo.email} / Customer@12345`);
  console.log(`Products: ${productRecords.length} bicycles across ${categories.length} categories.\n`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
