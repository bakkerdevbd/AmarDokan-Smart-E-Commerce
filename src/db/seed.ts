import { db } from './index.ts';
import {
  categories,
  coupons,
  courierProviders,
  deliveryDistricts,
  faqItems,
  homepageSections,
  legalPages,
  offerPopups,
  products,
  themeSettings,
} from './schema.ts';
import { DEFAULT_COURIER_PARTNER_SEEDS } from '../utils/courier.ts';
import { DEFAULT_FAQ_SEEDS, DEFAULT_TERMS_PAGE } from '../utils/contentPages.ts';

// High-res product images generated in the app
const earbudsImg = '/src/assets/images/product_earbuds_pro_1794203718542.jpg';
const smartwatchImg = '/src/assets/images/product_smartwatch_ultra_1794203719515.jpg';
const panjabiImg = '/src/assets/images/product_cotton_panjabi_1794203720560.jpg';
const leatherBagImg = '/src/assets/images/product_leather_bag_1794203720153.jpg';

async function seedDefaultDistrictsIfEmpty() {
  const existingDistricts = await db.select().from(deliveryDistricts).limit(1);
  if (existingDistricts.length > 0) return;

  await db.insert(deliveryDistricts).values([
    { nameBn: 'ঢাকা সিটি', nameEn: 'Dhaka City', deliveryCharge: 60, isActive: true, position: 1 },
    { nameBn: 'চট্টগ্রাম', nameEn: 'Chittagong', deliveryCharge: 120, isActive: true, position: 2 },
    { nameBn: 'সিলেট', nameEn: 'Sylhet', deliveryCharge: 120, isActive: true, position: 3 },
    { nameBn: 'রাজশাহী', nameEn: 'Rajshahi', deliveryCharge: 120, isActive: true, position: 4 },
    { nameBn: 'খুলনা', nameEn: 'Khulna', deliveryCharge: 120, isActive: true, position: 5 },
    { nameBn: 'বরিশাল', nameEn: 'Barishal', deliveryCharge: 120, isActive: true, position: 6 },
    { nameBn: 'অন্যান্য জেলা', nameEn: 'All Other Districts', deliveryCharge: 120, isActive: true, position: 7 },
  ]);
}

async function seedDefaultCourierProvidersIfEmpty() {
  await db
    .insert(courierProviders)
    .values(DEFAULT_COURIER_PARTNER_SEEDS)
    .onConflictDoNothing({ target: courierProviders.code });
}

async function seedDefaultContentPagesIfEmpty() {
  const existingFaqs = await db.select({ id: faqItems.id }).from(faqItems).limit(1);
  if (existingFaqs.length === 0) {
    await db.insert(faqItems).values(DEFAULT_FAQ_SEEDS);
  }

  await db
    .insert(legalPages)
    .values(DEFAULT_TERMS_PAGE)
    .onConflictDoNothing({ target: legalPages.slug });
}

async function seedDefaultPromotionsIfEmpty() {
  const existingCoupons = await db.select({ id: coupons.id }).from(coupons).limit(1);
  if (existingCoupons.length === 0) {
    await db
      .insert(coupons)
      .values({
        code: 'WELCOME10',
        titleBn: 'নতুন গ্রাহক স্বাগতম অফার',
        titleEn: 'Welcome 10% Discount',
        descriptionBn: '৫০০+ টাকার যেকোনো অর্ডারে ১০% ছাড় (সর্বোচ্চ ৳৫০০ পর্যন্ত)।',
        descriptionEn: 'Enjoy 10% off orders over ৳500 (capped at ৳500).',
        discountType: 'percentage',
        discountValue: 10,
        maxDiscountAmount: 500,
        minOrderAmount: 500,
        usageLimit: 500,
        usedCount: 0,
        perUserLimit: 3,
        firstOrderOnly: false,
        applicableCategories: [],
        applicableProductIds: [],
        allowedPaymentMethods: [],
        isPublic: true,
        isActive: true,
      })
      .onConflictDoNothing({ target: coupons.code });
  }

  const existingOffers = await db.select({ id: offerPopups.id }).from(offerPopups).limit(1);
  if (existingOffers.length === 0) {
    await db.insert(offerPopups).values({
      titleBn: 'স্পেশাল মেগা অফার — সব পণ্যে ১০% ছাড়!',
      titleEn: 'Special Mega Offer — Flat 10% Off Today!',
      subtitleBn: 'নিচের Get Offer বাটনে ক্লিক করে WELCOME10 কুপন কোডটি সরাসরি অ্যাপ্লাই করুন এবং সাশ্রয়ী মূল্যে শপিং করুন।',
      subtitleEn: 'Click Get Offer below to automatically apply promo code WELCOME10 at checkout and save up to ৳500.',
      badgeBn: 'ফ্ল্যাশ অফার',
      badgeEn: 'LIMITED OFFER',
      imageUrl: smartwatchImg,
      buttonTextBn: 'অফারটি নিন',
      buttonTextEn: 'Get Offer',
      buttonUrl: '#store-sections',
      couponCode: 'WELCOME10',
      delaySeconds: 1,
      showOncePerSession: true,
      isActive: true,
      position: 1,
    });
  }
}

export async function seedDatabaseIfEmpty() {
  try {
    await seedDefaultDistrictsIfEmpty();
    await seedDefaultCourierProvidersIfEmpty();
    await seedDefaultContentPagesIfEmpty();
    await seedDefaultPromotionsIfEmpty();

    const existingProducts = await db.select().from(products).limit(1);
    if (existingProducts.length > 0) {
      console.log('Database already seeded. Skipping initial seeding.');
      return;
    }

    console.log('Seeding PostgreSQL database with initial catalog, categories, theme and sections...');

    // 1. Seed Categories
    await db.insert(categories).values([
      { slug: 'electronics', nameBn: 'ইলেকট্রনিক্স ও গ্যাজেটস', nameEn: 'Electronics & Gadgets', itemCount: 124, icon: 'Laptop' },
      { slug: 'fashion', nameBn: 'ফ্যাশন ও লাইফস্টাইল', nameEn: 'Fashion & Lifestyle', itemCount: 280, icon: 'Shirt' },
      { slug: 'leather-goods', nameBn: 'লেদার ও ট্রাভেল গিয়ার', nameEn: 'Leather & Travel', itemCount: 65, icon: 'Briefcase' },
      { slug: 'home-decor', nameBn: 'হোম ডেকোর ও লিভিং', nameEn: 'Home & Living', itemCount: 92, icon: 'Home' },
      { slug: 'organic-grocery', nameBn: 'অর্গানিক গ্রোসারি', nameEn: 'Organic Grocery', itemCount: 110, icon: 'Apple' },
    ]);

    // 2. Seed Products
    await db.insert(products).values([
      {
        slug: 'soundpulse-anc-wireless-earbuds',
        nameBn: 'সাউন্ডপালস প্রো এএনসি ওয়্যারলেস ইয়ারবাডস',
        nameEn: 'SoundPulse Pro ANC Wireless Earbuds',
        descriptionBn: 'অ্যাক্টিভ নয়েজ ক্যান্সেলেশন, ৪০ ঘণ্টা ব্যাটারি লাইফ, স্টুডিও-গ্রেড বাস এবং আইপিএক্স৫ ওয়াটার রেজিস্ট্যান্স।',
        descriptionEn: 'Active noise cancellation, 40-hour battery life, studio-grade bass, and IPX5 water resistance.',
        categoryId: 'electronics',
        categoryNameBn: 'ইলেকট্রনিক্স',
        categoryNameEn: 'Electronics',
        price: 3450,
        compareAtPrice: 4200,
        rating: '4.80',
        reviewCount: 142,
        stock: 45,
        sku: 'SP-EB-01',
        badgeBn: 'হট ডিল',
        badgeEn: 'Hot Deal',
        image: earbudsImg,
        salesCount: 890,
        isNewArrival: false,
        isTopSelling: true,
        isJustForYou: true,
      },
      {
        slug: 'titan-sport-ultra-smartwatch',
        nameBn: 'টাইটান স্পোর্ট আল্ট্রা টাইটানিয়াম স্মার্টওয়াচ',
        nameEn: 'Titan Sport Ultra Titanium Smartwatch',
        descriptionBn: 'অ্যামোলেড ডিসপ্লে, হার্ট রেট ও এসপিও২ ট্র্যাকার, ব্লুটুথ কলিং এবং ওয়াটারপ্রুফ টাইটানিয়াম ফিনিশ।',
        descriptionEn: 'AMOLED display, heart rate and SpO2 tracking, Bluetooth calling, and rugged titanium chassis.',
        categoryId: 'electronics',
        categoryNameBn: 'ইলেকট্রনিক্স',
        categoryNameEn: 'Electronics',
        price: 5290,
        compareAtPrice: 6500,
        rating: '4.90',
        reviewCount: 96,
        stock: 22,
        sku: 'TS-SW-02',
        badgeBn: 'সেরা পণ্য',
        badgeEn: 'Best Seller',
        image: smartwatchImg,
        salesCount: 1240,
        isNewArrival: false,
        isTopSelling: true,
        isJustForYou: true,
      },
      {
        slug: 'heritage-indigo-embroidered-cotton-panjabi',
        nameBn: 'হেরিটেজ ইন্ডিগো এমব্রয়ডারিড প্রিমিয়াম কটন পাঞ্জাবি',
        nameEn: 'Heritage Indigo Embroidered Cotton Panjabi',
        descriptionBn: '১০০% খাঁটি মিশরীয় সুতি কাপড়, কলার ও বুকে সূক্ষ্ম জরি কাজের এমব্রয়ডারি। উৎসব ও আভিজাত্যের প্রতীক।',
        descriptionEn: '100% pure Egyptian combed cotton with handcrafted collar embroidery. Timeless festive elegance.',
        categoryId: 'fashion',
        categoryNameBn: 'ফ্যাশন',
        categoryNameEn: 'Fashion',
        price: 2850,
        compareAtPrice: 3200,
        rating: '4.70',
        reviewCount: 68,
        stock: 35,
        sku: 'HP-PJ-03',
        badgeBn: 'নতুন কালেকশন',
        badgeEn: 'New Collection',
        image: panjabiImg,
        salesCount: 420,
        isNewArrival: true,
        isTopSelling: false,
        isJustForYou: true,
      },
      {
        slug: 'artisan-vintage-leather-messenger-bag',
        nameBn: 'আর্টিসান ভিন্টেজ ব্রাউন জেনুইন লেদার ল্যাপটপ ব্যাগ',
        nameEn: 'Artisan Vintage Genuine Leather Messenger Bag',
        descriptionBn: 'ফুল-গ্রেইন প্রিমিয়াম লেদার, ১৫.৬ ইঞ্চি ল্যাপটপ কমপার্টমেন্ট এবং অ্যান্টিক ব্রাস হার্ডওয়্যার।',
        descriptionEn: 'Full-grain vintage brown leather, padded 15.6 inch laptop sleeve with antique brass fittings.',
        categoryId: 'leather-goods',
        categoryNameBn: 'লেদার ও ট্রাভেল',
        categoryNameEn: 'Leather & Travel',
        price: 6800,
        compareAtPrice: 7990,
        rating: '4.90',
        reviewCount: 54,
        stock: 14,
        sku: 'AV-LB-04',
        badgeBn: 'এক্সক্লুসিভ',
        badgeEn: 'Exclusive',
        image: leatherBagImg,
        salesCount: 310,
        isNewArrival: true,
        isTopSelling: true,
        isJustForYou: true,
      },
      {
        slug: 'nordic-minimal-bamboo-desk-organizer',
        nameBn: 'নর্ডিক মিনিমাল ব্যাম্বু ডেস্ক অর্গানাইজার',
        nameEn: 'Nordic Minimalist Bamboo Desk Organizer',
        descriptionBn: 'পরিবেশবান্ধব প্রাকৃতিক বাঁশ দিয়ে তৈরি। ওয়্যারলেস চার্জিং ডক ও পেন স্ট্যান্ড সংবলিত।',
        descriptionEn: 'Eco-friendly sustainable bamboo craft with built-in fast wireless charging stand.',
        categoryId: 'home-decor',
        categoryNameBn: 'হোম ডেকোর',
        categoryNameEn: 'Home & Living',
        price: 1450,
        compareAtPrice: 1750,
        rating: '4.60',
        reviewCount: 38,
        stock: 60,
        sku: 'NM-DO-05',
        badgeBn: 'ইকো-ফ্রেন্ডলি',
        badgeEn: 'Eco Friendly',
        image: earbudsImg,
        salesCount: 290,
        isNewArrival: true,
        isTopSelling: false,
        isJustForYou: false,
      },
      {
        slug: 'pure-sundarbans-wild-honey-500g',
        nameBn: 'সুন্দরবনের খাঁটি প্রাকৃতিক খলিসা ফুলের মধু ৫০০ গ্রাম',
        nameEn: 'Pure Sundarbans Natural Floral Honey 500g',
        descriptionBn: 'সুন্দরবনের গভীর অরণ্য থেকে সরাসরি সংগৃহীত ১০০% বিশুদ্ধ ও কাঁচা অপরিশোধিত মধু।',
        descriptionEn: '100% natural, raw, unprocessed forest honey harvested sustainably from Sundarbans.',
        categoryId: 'organic-grocery',
        categoryNameBn: 'গ্রোসারি',
        categoryNameEn: 'Grocery',
        price: 950,
        compareAtPrice: 1100,
        rating: '4.90',
        reviewCount: 210,
        stock: 80,
        sku: 'SB-HN-06',
        badgeBn: 'অর্গানিক',
        badgeEn: '100% Organic',
        image: panjabiImg,
        salesCount: 1540,
        isNewArrival: false,
        isTopSelling: true,
        isJustForYou: true,
      },
      {
        slug: 'pro-gaming-mechanical-keyboard',
        nameBn: 'মেকানিক্যাল আরজিবি হট-সোয়াপ কীবোর্ড',
        nameEn: 'Pro Mechanical RGB Hot-Swap Keyboard',
        descriptionBn: 'কাস্টম লুবড রেড সুইচ, পিবিটি ডাবল-শট কি-ক্যাপ এবং টাইপ-সি ডিটাচেবল কেবল।',
        descriptionEn: 'Custom pre-lubed linear switches, PBT double-shot keycaps, and detachable Type-C braided cable.',
        categoryId: 'electronics',
        categoryNameBn: 'ইলেকট্রনিক্স',
        categoryNameEn: 'Electronics',
        price: 4100,
        compareAtPrice: 4800,
        rating: '4.80',
        reviewCount: 77,
        stock: 28,
        sku: 'PG-KB-07',
        badgeBn: 'হট ড্রপ',
        badgeEn: 'Hot Drop',
        image: smartwatchImg,
        salesCount: 580,
        isNewArrival: true,
        isTopSelling: false,
        isJustForYou: true,
      },
      {
        slug: 'classic-genuine-leather-bifold-wallet',
        nameBn: 'ক্লাসিক জেনুইন লেদার আরএফআইডি ওয়ালেট',
        nameEn: 'Classic Genuine Leather RFID Bifold Wallet',
        descriptionBn: 'আরএফআইডি প্রটেকশন, ৮টি কার্ড স্লট এবং টেকসই হ্যান্ড-স্টিচড লেদার কারিগরী।',
        descriptionEn: 'RFID theft-shield lining, 8 dedicated card slots, and artisanal hand-burnished edges.',
        categoryId: 'leather-goods',
        categoryNameBn: 'লেদার ও ট্রাভেল',
        categoryNameEn: 'Leather & Travel',
        price: 1350,
        compareAtPrice: 1650,
        rating: '4.70',
        reviewCount: 92,
        stock: 45,
        sku: 'CL-WL-08',
        badgeBn: 'সেরা উপহার',
        badgeEn: 'Best Gift',
        image: leatherBagImg,
        salesCount: 720,
        isNewArrival: false,
        isTopSelling: true,
        isJustForYou: true,
      },
    ]);

    // 3. Seed Homepage Sections
    await db.insert(homepageSections).values([
      {
        sectionKey: 'sec-just-for-you',
        type: 'just_for_you',
        titleBn: 'শুধুমাত্র আপনার জন্য (Just For You)',
        titleEn: 'Just For You',
        subtitleBn: 'আপনার পছন্দ ও ব্রাউজিং অনুমানের ওপর ভিত্তি করে সাজানো',
        subtitleEn: 'Curated products tailored to your browsing preferences',
        enabled: true,
        displayMode: 'grid',
        columns: 6,
        limitCount: 12,
        showViewAll: true,
        position: 1,
      },
      {
        sectionKey: 'sec-top-selling',
        type: 'top_selling',
        titleBn: 'সবচেয়ে বিক্রিত পণ্যসমূহ (Top Selling)',
        titleEn: 'Top Selling Items',
        subtitleBn: 'এই সপ্তাহের সেরা বিক্রিত ও জনপ্রিয় কালেকশন',
        subtitleEn: 'Most loved and highest sold items this week',
        enabled: true,
        displayMode: 'grid',
        columns: 6,
        limitCount: 12,
        showViewAll: true,
        position: 2,
      },
      {
        sectionKey: 'sec-new-arrivals',
        type: 'new_arrivals',
        titleBn: 'নতুন আগমন (New Arrivals)',
        titleEn: 'Latest Items & New Arrivals',
        subtitleBn: 'নতুন ট্রেন্ডি ও প্রিমিয়াম স্টকের সমাহার',
        subtitleEn: 'Fresh drops and newly listed collections',
        enabled: true,
        displayMode: 'grid',
        columns: 5,
        limitCount: 10,
        showViewAll: true,
        position: 3,
      },
      {
        sectionKey: 'sec-category-electronics',
        type: 'category_products',
        categoryId: 'electronics',
        titleBn: 'ইলেকট্রনিক্স জোন (Electronics Hub)',
        titleEn: 'Electronics Hub',
        subtitleBn: 'স্মার্ট লাইফস্টাইল ও টেকনোলজি গ্যাজেট',
        subtitleEn: 'Smart wearables and productivity gadgets',
        enabled: true,
        displayMode: 'grid',
        columns: 6,
        limitCount: 6,
        showViewAll: true,
        position: 4,
      },
    ]);

    // 4. Seed Theme Settings
    await db.insert(themeSettings).values({
      themeName: 'Modern Emerald & Slate',
      mode: 'light',
      primaryColor: '#059669',
      accentColor: '#d97706',
      layoutMode: 'container',
      containerMaxWidth: '1440px',
      cardStyle: 'bordered',
      borderRadius: 'rounded-xl',
    });

    console.log('Database seeding successfully finished.');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
}
