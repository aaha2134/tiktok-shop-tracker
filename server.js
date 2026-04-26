const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'Accept-Language': 'ja-JP,ja;q=0.9,en-US;q=0.8,en;q=0.7',
  'Referer': 'https://shop.tiktok.com/',
};

// TikTok Shop Creative Center - トレンド商品
async function fetchTrendingFromCreativeCenter(category = '') {
  try {
    const params = {
      period: 7,
      page: 1,
      limit: 20,
      country: 'JP',
      sort_by: 'sales',
    };
    if (category) params.category_id = category;

    const res = await axios.get('https://ads.tiktok.com/creative_radar_api/v1/top_products/list', {
      params,
      headers: {
        ...HEADERS,
        'Referer': 'https://ads.tiktok.com/business/creativecenter/top-products/pc/en',
      },
      timeout: 10000,
    });
    return res.data;
  } catch (e) {
    return null;
  }
}

// TikTok Shop 商品検索 (非公式エンドポイント)
async function searchTikTokShopProducts(keyword = 'trending', sortBy = 'sales_volume') {
  try {
    const res = await axios.post(
      'https://shop.tiktok.com/api/v1/tiktok/shop/search/product',
      {
        keyword,
        page_number: 1,
        page_size: 20,
        sort_type: sortBy === 'sales_volume' ? 2 : 1,
        filter_list: [],
      },
      {
        headers: {
          ...HEADERS,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );
    return res.data;
  } catch (e) {
    return null;
  }
}

// Kalodata スクレイピング (TikTok Shop分析ツール)
async function scrapeKalodata() {
  try {
    const res = await axios.get('https://www.kalodata.com/product', {
      headers: HEADERS,
      timeout: 10000,
    });
    const $ = cheerio.load(res.data);
    const products = [];
    // ページ構造に応じてセレクタを調整
    $('.product-item, [class*="product-card"], [class*="ProductCard"]').each((i, el) => {
      if (i >= 20) return false;
      const name = $(el).find('[class*="name"], [class*="title"], h3, h4').first().text().trim();
      const price = $(el).find('[class*="price"]').first().text().trim();
      const sales = $(el).find('[class*="sale"], [class*="sold"]').first().text().trim();
      if (name) products.push({ name, price, sales, source: 'kalodata' });
    });
    return products;
  } catch (e) {
    return [];
  }
}

// モックデータ (API取得失敗時のフォールバック)
function getMockProducts(category = 'all') {
  const allProducts = [
    // 電子機器
    { id: 1,  name: 'ワイヤレスイヤホン Bluetooth 5.3 ノイキャン搭載', category: '電子機器', price: '¥2,980', originalPrice: '¥5,980', discount: '50%OFF', salesNum: 12450, sales: '12,450件', rating: 4.8, growth: '+234%', image: null, tags: ['#TikTokMadeMeBuyIt', '#イヤホン'] },
    { id: 2,  name: 'スマートウォッチ 血圧・血糖測定対応 防水', category: '電子機器', price: '¥4,580', originalPrice: '¥12,000', discount: '62%OFF', salesNum: 7456, sales: '7,456件', rating: 4.6, growth: '+145%', image: null, tags: ['#スマートウォッチ', '#健康管理'] },
    { id: 3,  name: '防水ワイヤレス充電器 15W Qi2対応 急速充電', category: '電子機器', price: '¥1,680', originalPrice: '¥3,200', discount: '48%OFF', salesNum: 3234, sales: '3,234件', rating: 4.6, growth: '+45%', image: null, tags: ['#充電器', '#ワイヤレス'] },
    { id: 4,  name: 'ミニプロジェクター 4K対応 WiFi Bluetooth', category: '電子機器', price: '¥8,980', originalPrice: '¥18,000', discount: '50%OFF', salesNum: 2890, sales: '2,890件', rating: 4.5, growth: '+67%', image: null, tags: ['#プロジェクター', '#ホームシアター'] },
    { id: 5,  name: 'スマホ三脚 伸縮式 Bluetooth リモコン付き', category: '電子機器', price: '¥1,280', originalPrice: '¥2,800', discount: '54%OFF', salesNum: 5670, sales: '5,670件', rating: 4.7, growth: '+112%', image: null, tags: ['#三脚', '#TikTok撮影'] },
    { id: 6,  name: 'リングライト 自撮り用 LED 調光調色', category: '電子機器', price: '¥2,280', originalPrice: '¥4,500', discount: '49%OFF', salesNum: 4320, sales: '4,320件', rating: 4.8, growth: '+89%', image: null, tags: ['#リングライト', '#撮影'] },
    // 美容・コスメ
    { id: 7,  name: 'スキンケア 美容液 ビタミンC 高濃度 30ml', category: '美容・コスメ', price: '¥1,580', originalPrice: '¥3,200', discount: '51%OFF', salesNum: 9823, sales: '9,823件', rating: 4.9, growth: '+189%', image: null, tags: ['#美容液', '#スキンケア'] },
    { id: 8,  name: 'LED光療ネイルライト 48W プロ仕様 タイマー付', category: '美容・コスメ', price: '¥1,280', originalPrice: '¥2,500', discount: '49%OFF', salesNum: 8234, sales: '8,234件', rating: 4.7, growth: '+156%', image: null, tags: ['#ネイル', '#セルフネイル'] },
    { id: 9,  name: 'ヒアルロン酸 原液 導入美容液 50ml', category: '美容・コスメ', price: '¥980', originalPrice: '¥2,200', discount: '55%OFF', salesNum: 6780, sales: '6,780件', rating: 4.8, growth: '+134%', image: null, tags: ['#ヒアルロン酸', '#保湿'] },
    { id: 10, name: 'マイクロニードルパッチ 目元 ほうれい線ケア', category: '美容・コスメ', price: '¥1,480', originalPrice: '¥3,000', discount: '51%OFF', salesNum: 5430, sales: '5,430件', rating: 4.6, growth: '+98%', image: null, tags: ['#マイクロニードル', '#エイジングケア'] },
    { id: 11, name: 'RF美顔器 EMS リフトアップ 温冷ケア', category: '美容・コスメ', price: '¥5,980', originalPrice: '¥15,000', discount: '60%OFF', salesNum: 3210, sales: '3,210件', rating: 4.7, growth: '+78%', image: null, tags: ['#美顔器', '#リフトアップ'] },
    { id: 12, name: 'オールインワンジェル 保湿クリーム 大容量200g', category: '美容・コスメ', price: '¥1,180', originalPrice: '¥2,400', discount: '51%OFF', salesNum: 7890, sales: '7,890件', rating: 4.7, growth: '+167%', image: null, tags: ['#オールインワン', '#保湿'] },
    // 健康食品
    { id: 13, name: 'コラーゲン ドリンク 美肌サポート 30本入', category: '健康食品', price: '¥3,280', originalPrice: '¥6,000', discount: '45%OFF', salesNum: 5678, sales: '5,678件', rating: 4.8, growth: '+98%', image: null, tags: ['#コラーゲン', '#美容'] },
    { id: 14, name: 'プロテイン ホエイ バニラ味 1kg 筋トレ向け', category: '健康食品', price: '¥2,980', originalPrice: '¥5,500', discount: '46%OFF', salesNum: 4560, sales: '4,560件', rating: 4.6, growth: '+76%', image: null, tags: ['#プロテイン', '#筋トレ'] },
    { id: 15, name: 'マルチビタミン＆ミネラル 180粒 3ヶ月分', category: '健康食品', price: '¥1,880', originalPrice: '¥3,800', discount: '51%OFF', salesNum: 6230, sales: '6,230件', rating: 4.7, growth: '+112%', image: null, tags: ['#ビタミン', '#サプリ'] },
    { id: 16, name: '腸活 乳酸菌 サプリ 60億個配合 30日分', category: '健康食品', price: '¥1,580', originalPrice: '¥3,200', discount: '51%OFF', salesNum: 3450, sales: '3,450件', rating: 4.5, growth: '+65%', image: null, tags: ['#腸活', '#乳酸菌'] },
    { id: 17, name: 'MCTオイル 中鎖脂肪酸 ダイエットサポート 460g', category: '健康食品', price: '¥2,480', originalPrice: '¥4,800', discount: '48%OFF', salesNum: 2870, sales: '2,870件', rating: 4.6, growth: '+54%', image: null, tags: ['#MCTオイル', '#ダイエット'] },
    // ファッション
    { id: 18, name: 'ワイドパンツ ハイウエスト カジュアル 春夏', category: 'ファッション', price: '¥2,480', originalPrice: '¥4,800', discount: '48%OFF', salesNum: 8920, sales: '8,920件', rating: 4.7, growth: '+178%', image: null, tags: ['#ファッション', '#ワイドパンツ'] },
    { id: 19, name: 'オーバーサイズ Tシャツ ストリート ユニセックス', category: 'ファッション', price: '¥1,480', originalPrice: '¥2,800', discount: '47%OFF', salesNum: 11230, sales: '11,230件', rating: 4.6, growth: '+201%', image: null, tags: ['#Tシャツ', '#ストリート'] },
    { id: 20, name: 'スニーカー 厚底 ホワイト 軽量 22-26cm', category: 'ファッション', price: '¥3,980', originalPrice: '¥8,000', discount: '50%OFF', salesNum: 6780, sales: '6,780件', rating: 4.8, growth: '+134%', image: null, tags: ['#スニーカー', '#厚底'] },
    { id: 21, name: 'ショルダーバッグ ミニ 韓国風 多収納', category: 'ファッション', price: '¥2,280', originalPrice: '¥4,500', discount: '49%OFF', salesNum: 5430, sales: '5,430件', rating: 4.7, growth: '+98%', image: null, tags: ['#バッグ', '#韓国ファッション'] },
    { id: 22, name: 'UV カーディガン ロング 薄手 UPF50+', category: 'ファッション', price: '¥1,980', originalPrice: '¥3,800', discount: '48%OFF', salesNum: 9870, sales: '9,870件', rating: 4.8, growth: '+192%', image: null, tags: ['#UV対策', '#カーディガン'] },
    // 家電
    { id: 23, name: 'ポータブル扇風機 首掛け USB充電 静音', category: '家電', price: '¥1,980', originalPrice: '¥3,800', discount: '48%OFF', salesNum: 6789, sales: '6,789件', rating: 4.5, growth: '+123%', image: null, tags: ['#扇風機', '#夏グッズ'] },
    { id: 24, name: '空気清浄機 小型 卓上 HEPA フィルター', category: '家電', price: '¥3,480', originalPrice: '¥7,000', discount: '50%OFF', salesNum: 4560, sales: '4,560件', rating: 4.6, growth: '+87%', image: null, tags: ['#空気清浄機', '#花粉対策'] },
    { id: 25, name: 'ハンディスチーマー 衣類用 携帯型 30秒加熱', category: '家電', price: '¥2,780', originalPrice: '¥5,500', discount: '49%OFF', salesNum: 3210, sales: '3,210件', rating: 4.7, growth: '+65%', image: null, tags: ['#スチーマー', '#アイロン'] },
    { id: 26, name: '電動歯ブラシ 音波式 替えブラシ8本付き', category: '家電', price: '¥2,480', originalPrice: '¥5,000', discount: '50%OFF', salesNum: 5670, sales: '5,670件', rating: 4.8, growth: '+112%', image: null, tags: ['#電動歯ブラシ', '#オーラルケア'] },
    // スポーツ
    { id: 27, name: 'ヨガマット 厚手 6mm 吸盤式 滑り止め', category: 'スポーツ', price: '¥2,180', originalPrice: '¥4,500', discount: '52%OFF', salesNum: 4567, sales: '4,567件', rating: 4.7, growth: '+87%', image: null, tags: ['#ヨガ', '#フィットネス'] },
    { id: 28, name: 'ミニ電動マッサージガン 筋膜リリース 5段階', category: 'スポーツ', price: '¥3,480', originalPrice: '¥8,000', discount: '57%OFF', salesNum: 4123, sales: '4,123件', rating: 4.6, growth: '+76%', image: null, tags: ['#マッサージ', '#筋肉ケア'] },
    { id: 29, name: 'トレーニングチューブ 5本セット 収納袋付き', category: 'スポーツ', price: '¥980', originalPrice: '¥2,000', discount: '51%OFF', salesNum: 7890, sales: '7,890件', rating: 4.7, growth: '+156%', image: null, tags: ['#トレーニング', '#宅トレ'] },
    { id: 30, name: 'ランニングシューズ メッシュ 軽量 衝撃吸収', category: 'スポーツ', price: '¥4,280', originalPrice: '¥8,500', discount: '50%OFF', salesNum: 3450, sales: '3,450件', rating: 4.6, growth: '+65%', image: null, tags: ['#ランニング', '#スポーツ'] },
    { id: 31, name: 'フォームローラー 筋膜リリース 高密度 格子状', category: 'スポーツ', price: '¥1,480', originalPrice: '¥3,000', discount: '51%OFF', salesNum: 5430, sales: '5,430件', rating: 4.8, growth: '+98%', image: null, tags: ['#フォームローラー', '#ストレッチ'] },
    // キッチン
    { id: 32, name: 'シリコン調理スプーンセット 5点 耐熱200℃', category: 'キッチン', price: '¥890', originalPrice: '¥1,800', discount: '51%OFF', salesNum: 3456, sales: '3,456件', rating: 4.8, growth: '+54%', image: null, tags: ['#キッチン', '#料理'] },
    { id: 33, name: '電動コーヒーミル 充電式 ステンレス刃', category: 'キッチン', price: '¥2,980', originalPrice: '¥5,800', discount: '49%OFF', salesNum: 2780, sales: '2,780件', rating: 4.7, growth: '+45%', image: null, tags: ['#コーヒー', '#コーヒーミル'] },
    { id: 34, name: 'シリコンバッグ 保存袋 M・L・XL 各2枚セット', category: 'キッチン', price: '¥1,280', originalPrice: '¥2,600', discount: '51%OFF', salesNum: 6230, sales: '6,230件', rating: 4.6, growth: '+112%', image: null, tags: ['#エコ', '#保存袋'] },
    { id: 35, name: 'フードプロセッサー 小型 みじん切り 600ml', category: 'キッチン', price: '¥3,480', originalPrice: '¥7,000', discount: '50%OFF', salesNum: 2890, sales: '2,890件', rating: 4.7, growth: '+54%', image: null, tags: ['#フードプロセッサー', '#時短料理'] },
    // 生活用品
    { id: 36, name: 'UV除菌ボックス スマホ・小物対応 10分除菌', category: '生活用品', price: '¥2,580', originalPrice: '¥5,000', discount: '48%OFF', salesNum: 3890, sales: '3,890件', rating: 4.5, growth: '+65%', image: null, tags: ['#除菌', '#UVライト'] },
    { id: 37, name: 'アイマスク 遮光 3D立体 睡眠改善 耳栓付き', category: '生活用品', price: '¥980', originalPrice: '¥2,000', discount: '51%OFF', salesNum: 2987, sales: '2,987件', rating: 4.7, growth: '+38%', image: null, tags: ['#睡眠', '#アイマスク'] },
    { id: 38, name: 'アロマディフューザー 超音波式 500ml 7色LED', category: '生活用品', price: '¥2,180', originalPrice: '¥4,200', discount: '48%OFF', salesNum: 4560, sales: '4,560件', rating: 4.7, growth: '+87%', image: null, tags: ['#アロマ', '#リラックス'] },
    { id: 39, name: '珪藻土バスマット 速乾 抗菌 45×35cm', category: '生活用品', price: '¥1,480', originalPrice: '¥2,800', discount: '47%OFF', salesNum: 5670, sales: '5,670件', rating: 4.6, growth: '+98%', image: null, tags: ['#珪藻土', '#バス用品'] },
    { id: 40, name: '折りたたみ収納ボックス 大容量 蓋付き 4個セット', category: '生活用品', price: '¥2,480', originalPrice: '¥4,800', discount: '48%OFF', salesNum: 3210, sales: '3,210件', rating: 4.5, growth: '+56%', image: null, tags: ['#収納', '#整理整頓'] },
    // ペット
    { id: 41, name: 'ペット自動給水器 2.5L 静音ポンプ フィルター付', category: 'ペット', price: '¥2,280', originalPrice: '¥4,500', discount: '49%OFF', salesNum: 4320, sales: '4,320件', rating: 4.8, growth: '+89%', image: null, tags: ['#ペット', '#猫', '#犬'] },
    { id: 42, name: '猫用おもちゃ 電動 羽根 自動回転 USB充電', category: 'ペット', price: '¥1,280', originalPrice: '¥2,600', discount: '51%OFF', salesNum: 6780, sales: '6,780件', rating: 4.7, growth: '+134%', image: null, tags: ['#猫', '#猫おもちゃ'] },
    { id: 43, name: 'ペット用 ブラシ 抜け毛取り スリッカー 犬猫兼用', category: 'ペット', price: '¥980', originalPrice: '¥2,000', discount: '51%OFF', salesNum: 5430, sales: '5,430件', rating: 4.6, growth: '+98%', image: null, tags: ['#ペットブラシ', '#トリミング'] },
    // ベビー・キッズ
    { id: 44, name: 'ベビーモニター ワイヤレス 1080P 双方向通話', category: 'ベビー・キッズ', price: '¥6,480', originalPrice: '¥13,000', discount: '50%OFF', salesNum: 2340, sales: '2,340件', rating: 4.8, growth: '+45%', image: null, tags: ['#ベビーモニター', '#育児'] },
    { id: 45, name: 'シリコン製 離乳食 食器セット 吸盤付き 6点', category: 'ベビー・キッズ', price: '¥1,680', originalPrice: '¥3,200', discount: '47%OFF', salesNum: 4560, sales: '4,560件', rating: 4.9, growth: '+87%', image: null, tags: ['#離乳食', '#ベビー食器'] },
    // 趣味・ホビー
    { id: 46, name: 'ハンドスピナー 光る 発光 LED バランストレーニング', category: '趣味・ホビー', price: '¥680', originalPrice: '¥1,500', discount: '55%OFF', salesNum: 9870, sales: '9,870件', rating: 4.4, growth: '+187%', image: null, tags: ['#ハンドスピナー', '#TikTok'] },
    { id: 47, name: 'ミニチュアフィギュア ガチャ 盲盒 サプライズBOX', category: '趣味・ホビー', price: '¥880', originalPrice: '¥1,800', discount: '51%OFF', salesNum: 12340, sales: '12,340件', rating: 4.5, growth: '+224%', image: null, tags: ['#ガチャ', '#盲盒', '#フィギュア'] },
    { id: 48, name: 'ダイヤモンドアート キット 30×30cm 初心者向け', category: '趣味・ホビー', price: '¥1,480', originalPrice: '¥2,800', discount: '47%OFF', salesNum: 6780, sales: '6,780件', rating: 4.7, growth: '+134%', image: null, tags: ['#ダイヤモンドアート', '#DIY'] },
    // 文具・オフィス
    { id: 49, name: 'ジェルペン 0.5mm 24色セット 速乾 にじまない', category: '文具・オフィス', price: '¥780', originalPrice: '¥1,600', discount: '51%OFF', salesNum: 8900, sales: '8,900件', rating: 4.8, growth: '+167%', image: null, tags: ['#文具', '#ジェルペン'] },
    { id: 50, name: 'ワイヤレスキーボード マウスセット 静音 薄型', category: '文具・オフィス', price: '¥2,880', originalPrice: '¥5,800', discount: '50%OFF', salesNum: 3450, sales: '3,450件', rating: 4.6, growth: '+65%', image: null, tags: ['#キーボード', '#テレワーク'] },
  ];

  let filtered = category === 'all' ? allProducts : allProducts.filter(p => p.category.includes(category));
  return filtered;
}

// API エンドポイント
app.get('/api/products', async (req, res) => {
  const { category = 'all', sort = 'sales', keyword = '', page = 1, limit = 20 } = req.query;
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit)));

  // 実際のAPIを試みる
  let products = [];
  let source = 'mock';

  const creativeData = await fetchTrendingFromCreativeCenter(category !== 'all' ? category : '');
  if (creativeData && creativeData.data && creativeData.data.products) {
    products = creativeData.data.products.map(p => ({
      id: p.item_id || p.id,
      name: p.title || p.item_title,
      category: p.category_name || '',
      price: p.min_price ? `¥${p.min_price.toLocaleString()}` : '---',
      salesNum: p.sold_count || 0,
      sales: p.sold_count ? `${p.sold_count.toLocaleString()}件` : '---',
      rating: p.rating || null,
      growth: p.growth_rate ? `+${p.growth_rate}%` : null,
      image: p.cover || p.image_url,
      tags: [],
      source: 'tiktok_creative',
    }));
    source = 'tiktok_creative';
  }

  // フォールバック
  if (products.length === 0) {
    products = getMockProducts(category === 'all' ? 'all' : category);
    source = 'demo';
  }

  // キーワードフィルタ
  if (keyword) {
    products = products.filter(p =>
      p.name.toLowerCase().includes(keyword.toLowerCase()) ||
      (p.tags && p.tags.some(t => t.includes(keyword)))
    );
  }

  // ソート
  if (sort === 'sales') {
    products.sort((a, b) => (b.salesNum || 0) - (a.salesNum || 0));
  } else if (sort === 'growth') {
    products.sort((a, b) => {
      const ag = parseFloat((a.growth || '0').replace(/[^0-9.-]/g, '')) || 0;
      const bg = parseFloat((b.growth || '0').replace(/[^0-9.-]/g, '')) || 0;
      return bg - ag;
    });
  } else if (sort === 'price_low') {
    products.sort((a, b) => {
      const ap = parseFloat((a.price || '0').replace(/[^0-9]/g, '')) || 0;
      const bp = parseFloat((b.price || '0').replace(/[^0-9]/g, '')) || 0;
      return ap - bp;
    });
  }

  const total = products.length;
  const totalPages = Math.ceil(total / limitNum);
  const offset = (pageNum - 1) * limitNum;
  const paged = products.slice(offset, offset + limitNum);

  res.json({ products: paged, source, total, page: pageNum, totalPages, limit: limitNum });
});

app.get('/api/categories', (req, res) => {
  res.json({
    categories: [
      { id: 'all',       name: 'すべて',       icon: '🛍️' },
      { id: '電子機器',  name: '電子機器',      icon: '📱' },
      { id: '美容・コスメ', name: '美容・コスメ', icon: '💄' },
      { id: '健康食品',  name: '健康食品',      icon: '💊' },
      { id: 'ファッション', name: 'ファッション', icon: '👗' },
      { id: '家電',      name: '家電',          icon: '🏠' },
      { id: 'スポーツ',  name: 'スポーツ',      icon: '⚽' },
      { id: 'キッチン',  name: 'キッチン',      icon: '🍳' },
      { id: '生活用品',  name: '生活用品',      icon: '🧴' },
      { id: 'ペット',    name: 'ペット',        icon: '🐾' },
      { id: '趣味・ホビー', name: '趣味・ホビー', icon: '🎮' },
      { id: '文具・オフィス', name: '文具・オフィス', icon: '✏️' },
      { id: 'ベビー・キッズ', name: 'ベビー・キッズ', icon: '👶' },
    ]
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`TikTok Shop Tracker running at http://localhost:${PORT}`);
});
