/* 由 build.py 自动生成，请勿手改；改数据请编辑 data/items.csv、data/recipes.csv */
;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.SHOP_DATA = factory(); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  return {
  "meta": {
    "builtAt": "2026-11-29 15:05",
    "source": "data/items.csv + data/recipes.csv",
    "itemCount": 148,
    "recipeCount": 148,
    "warnings": []
  },
  "config": {
    "title": "集市利润台",
    "subtitle": "蓝色星原 · 旅谣  ·  售价 / 成本 实时比值",
    "riseRate": 0.35,
    "defaultRisenGroups": [
      "糖心包菜",
      "新月薯"
    ],
    "presets": [
      {
        "name": "今日行情",
        "groups": [
          "糖心包菜",
          "新月薯"
        ]
      },
      {
        "name": "明日预告",
        "groups": [
          "金麦",
          "狼椒",
          "奇波素材"
        ]
      }
    ],
    "starRates": {
      "1": 1.0,
      "2": 1.25,
      "3": 1.5,
      "4": 2.0,
      "5": 2.5
    },
    "tierPrefixes": [
      "普通",
      "优质",
      "卓越",
      "完美",
      "臻品"
    ]
  },
  "items": [
    {
      "name": "优质新月薯泥",
      "category": "半成品",
      "tier": 2,
      "group": "磨坊",
      "price": 45,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通新月薯泥",
      "category": "半成品",
      "tier": 1,
      "group": "磨坊",
      "price": 36,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通派派粉",
      "category": "成品",
      "tier": 1,
      "group": "磨坊",
      "price": 54,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补；73 为涨后价"
    },
    {
      "name": "普通红茄酱",
      "category": "成品",
      "tier": 1,
      "group": "磨坊",
      "price": 72,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通金麦面粉",
      "category": "半成品",
      "tier": 1,
      "group": "磨坊",
      "price": 9,
      "basis": "原价",
      "confidence": "中",
      "source": "bag_food_a",
      "alias": [],
      "note": "卡片底部被裁，价格读到9"
    },
    {
      "name": "优质丰盈玉米",
      "category": "原材料",
      "tier": 2,
      "group": "矿物",
      "price": 5,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "优质新月薯",
      "category": "原材料",
      "tier": 2,
      "group": "作物",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "优质水灵瓜",
      "category": "原材料",
      "tier": 2,
      "group": "作物",
      "price": 38,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "优质派派",
      "category": "原材料",
      "tier": 2,
      "group": "派派",
      "price": 14,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "优质狼椒",
      "category": "原材料",
      "tier": 2,
      "group": "作物",
      "price": 14,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "优质糖心包菜",
      "category": "原材料",
      "tier": 2,
      "group": "作物",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "优质红茄",
      "category": "原材料",
      "tier": 2,
      "group": "作物",
      "price": 19,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "优质脆心红萝",
      "category": "原材料",
      "tier": 2,
      "group": "脆心红萝",
      "price": 7,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "优质金麦",
      "category": "原材料",
      "tier": 2,
      "group": "作物",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "元素凝质",
      "category": "原材料",
      "tier": 0,
      "group": "未分类",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "兽灵之角",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "凝形晶核",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "加杜莲",
      "category": "原材料",
      "tier": 0,
      "group": "未分类",
      "price": 5,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "卓越丰盈玉米",
      "category": "原材料",
      "tier": 3,
      "group": "矿物",
      "price": 6,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "卓越新月薯",
      "category": "原材料",
      "tier": 3,
      "group": "作物",
      "price": 12,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 17 含35%"
    },
    {
      "name": "卓越糖心包菜",
      "category": "原材料",
      "tier": 3,
      "group": "作物",
      "price": 12,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 17 含35%"
    },
    {
      "name": "卓越红茄",
      "category": "原材料",
      "tier": 3,
      "group": "作物",
      "price": 24,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "卓越脆心红萝",
      "category": "原材料",
      "tier": 3,
      "group": "脆心红萝",
      "price": 9,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "卓越金麦",
      "category": "原材料",
      "tier": 3,
      "group": "作物",
      "price": 4,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "坚岩",
      "category": "原材料",
      "tier": 0,
      "group": "未分类",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "坚岩砖",
      "category": "原材料",
      "tier": 0,
      "group": "石",
      "price": 11,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "完整的兽皮",
      "category": "原材料",
      "tier": 0,
      "group": "皮",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 5 含35%"
    },
    {
      "name": "密文轮盘",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "尘石",
      "category": "原材料",
      "tier": 0,
      "group": "石",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "尘石砖",
      "category": "半成品",
      "tier": 0,
      "group": "熔炉",
      "price": 5,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "岚灵花",
      "category": "原材料",
      "tier": 0,
      "group": "花材",
      "price": 5,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "幽光鳞片",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "斑斓飞羽",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "新鲜的兽肉",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "price": 5,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "新鲜的禽肉",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "price": 5,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "新鲜的蛋",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "price": 1,
      "basis": "原价",
      "confidence": "高",
      "source": "tempdir",
      "alias": [],
      "note": "用户提供原价"
    },
    {
      "name": "星质原液",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通丰盈玉米",
      "category": "原材料",
      "tier": 1,
      "group": "矿物",
      "price": 4,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通新月薯",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "price": 8,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 11 含35%"
    },
    {
      "name": "普通水灵瓜",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "price": 32,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通派派",
      "category": "原材料",
      "tier": 1,
      "group": "派派",
      "price": 12,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "普通狼椒",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "price": 12,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通狼椒粉",
      "category": "半成品",
      "tier": 1,
      "group": "磨坊",
      "price": 54,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通玉米粉",
      "category": "半成品",
      "tier": 1,
      "group": "磨坊",
      "price": 18,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通糖心包菜",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "price": 8,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 11 含35%"
    },
    {
      "name": "普通红茄",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "price": 16,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通脆心红萝",
      "category": "原材料",
      "tier": 1,
      "group": "脆心红萝",
      "price": 6,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "普通金沙南瓜",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "price": 32,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通金麦",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "price": 2,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "月麻布",
      "category": "成品",
      "tier": 0,
      "group": "纺织",
      "price": 27,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "木炭",
      "category": "半成品",
      "tier": 0,
      "group": "熔炉",
      "price": 1,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "本质之砂",
      "category": "原材料",
      "tier": 0,
      "group": "未分类",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "森镜木鼓",
      "category": "成品",
      "tier": 0,
      "group": "手工",
      "price": 200,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 270 含35%"
    },
    {
      "name": "焰光石原石",
      "category": "原材料",
      "tier": 0,
      "group": "矿物",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "白糖",
      "category": "原材料",
      "tier": 0,
      "group": "未分类",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "糖"
      ],
      "note": "；与模板 #02 对齐"
    },
    {
      "name": "破损的兽皮",
      "category": "原材料",
      "tier": 0,
      "group": "皮",
      "price": 1,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "移形软壳",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "空脉叶片",
      "category": "原材料",
      "tier": 0,
      "group": "植物",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "粗糙皮革",
      "category": "成品",
      "tier": 0,
      "group": "制革",
      "price": 5,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 7 含35%"
    },
    {
      "name": "精皮革",
      "category": "成品",
      "tier": 0,
      "group": "制革",
      "price": 11,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 15 含35%"
    },
    {
      "name": "纤维",
      "category": "原材料",
      "tier": 0,
      "group": "未分类",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "细密软绒",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "耀目的丰盈玉米",
      "category": "原材料",
      "tier": 0,
      "group": "矿物",
      "price": 1400,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "耀目的金麦",
      "category": "原材料",
      "tier": 0,
      "group": "作物",
      "price": 700,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "苔覆土壤",
      "category": "原材料",
      "tier": 0,
      "group": "未分类",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "蓝晶",
      "category": "原材料",
      "tier": 0,
      "group": "矿物",
      "price": 80,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "蜜汁",
      "category": "原材料",
      "tier": 0,
      "group": "未分类",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "软木",
      "category": "原材料",
      "tier": 0,
      "group": "木",
      "price": 1,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "软木板",
      "category": "半成品",
      "tier": 0,
      "group": "手工",
      "price": 5,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [
        "木板"
      ],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "遗落旧蜕",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "醇厚的奶",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "金露花",
      "category": "原材料",
      "tier": 0,
      "group": "花材",
      "price": 5,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "锋锐利喙",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "镜铁矿",
      "category": "原材料",
      "tier": 0,
      "group": "矿物",
      "price": 4,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "镜铁锭",
      "category": "成品",
      "tier": 0,
      "group": "熔炉",
      "price": 16,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "闪锡矿",
      "category": "原材料",
      "tier": 0,
      "group": "矿物",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "青铜锭",
      "category": "半成品",
      "tier": 0,
      "group": "熔炉",
      "price": 13,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "顺滑凝脂",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "风铜矿",
      "category": "原材料",
      "tier": 0,
      "group": "风铜",
      "price": 2,
      "basis": "原价",
      "confidence": "低",
      "source": "bag_mat",
      "alias": [],
      "note": "卡片被裁，价格未读全"
    },
    {
      "name": "风铜锭",
      "category": "半成品",
      "tier": 0,
      "group": "熔炉",
      "price": 11,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "飞燕花",
      "category": "原材料",
      "tier": 0,
      "group": "花材",
      "price": 5,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "鳞光薄膜",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "黄玉",
      "category": "原材料",
      "tier": 0,
      "group": "矿物",
      "price": 40,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "优质友爱团子",
      "category": "成品",
      "tier": 2,
      "group": "烹饪",
      "price": 30,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "优质浓郁茄汁烩面",
      "category": "成品",
      "tier": 2,
      "group": "烹饪",
      "price": 786,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "优质金麦面包",
      "category": "成品",
      "tier": 2,
      "group": "烹饪",
      "price": 210,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "斑红菇",
      "category": "原材料",
      "tier": 0,
      "group": "料理",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通卷卷蛋饼",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 140,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通友爱团子",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 21,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通夏露露风味烤串",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 298,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通大块头炭烤肉",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 60,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通奶香薯泥",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 365,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 493 含35%"
    },
    {
      "name": "普通小份波波饼",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 18,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通幸运甜糕",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 313,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 423 含35%"
    },
    {
      "name": "普通惊奇爆谷",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 55,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [
        "爆米花"
      ],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通新月炖肉",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 385,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 520 含35%"
    },
    {
      "name": "普通星临者素肉丸",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 83,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 113 含35%"
    },
    {
      "name": "普通汁汁炖肉",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 308,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通派派酥",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 318,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通浮浮云朵糖",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 150,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通清爽沙拉",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 113,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 153 含35%"
    },
    {
      "name": "普通火辣辣辣红果",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 338,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通狼牙月薯",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 473,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通玉米煎饼",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 83,
      "basis": "原价",
      "confidence": "高",
      "source": "rec_corn",
      "alias": [],
      "note": "配方界面售价"
    },
    {
      "name": "普通璐璐卡营养餐",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 46,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通甘味酱菜",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 85,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通禽肉卷饼",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 48,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通红烩肉排",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 385,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通红茄汁",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 759,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通红茄蜜",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 76,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通红萝排骨汤",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 81,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通茄红肉丸",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 609,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 823 含35%"
    },
    {
      "name": "普通蛋烧满味",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 303,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通蜜汁新月薯",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 76,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通跑得快",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 298,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通隔夜金麦",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 160,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "普通风拂麦田",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 375,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 507 含35%"
    },
    {
      "name": "桃荔子",
      "category": "原材料",
      "tier": 0,
      "group": "料理",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "汁石",
      "category": "原材料",
      "tier": 0,
      "group": "料理",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "清月果",
      "category": "原材料",
      "tier": 0,
      "group": "料理",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "璐璐卡爱心药膳（改）",
      "category": "成品",
      "tier": 0,
      "group": "烹饪",
      "price": 14,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "红果",
      "category": "原材料",
      "tier": 0,
      "group": "料理",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "苗鸡木雕",
      "category": "成品",
      "tier": 0,
      "group": "手工",
      "price": 88,
      "basis": "原价",
      "confidence": "高",
      "source": "rec_wood",
      "alias": [],
      "note": "配方界面售价"
    },
    {
      "name": "苦阳果",
      "category": "原材料",
      "tier": 0,
      "group": "料理",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "金红蜜语",
      "category": "成品",
      "tier": 0,
      "group": "烹饪",
      "price": 37,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": ""
    },
    {
      "name": "云棉布",
      "category": "成品",
      "tier": 0,
      "group": "纺织",
      "price": 29,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对"
    },
    {
      "name": "凝质晶球",
      "category": "成品",
      "tier": 0,
      "group": "手工",
      "price": 38,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对"
    },
    {
      "name": "密文环饰",
      "category": "成品",
      "tier": 0,
      "group": "手工",
      "price": 41,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对"
    },
    {
      "name": "斑斓羽冠",
      "category": "成品",
      "tier": 0,
      "group": "手工",
      "price": 38,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对"
    },
    {
      "name": "普通丰获恩典",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 666,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对；900 为涨后价，index 箭头确认"
    },
    {
      "name": "普通南瓜杰克蛋糕",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 357,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对"
    },
    {
      "name": "普通双色派派糖",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 352,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对"
    },
    {
      "name": "普通圆滚滚南瓜包",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 368,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对"
    },
    {
      "name": "普通珍珠薯泥",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 1317,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对"
    },
    {
      "name": "普通秋日田园派",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 298,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对"
    },
    {
      "name": "普通谷仓满溢",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 300,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对；405 为涨后价，index 箭头确认"
    },
    {
      "name": "浮音风铃",
      "category": "成品",
      "tier": 0,
      "group": "手工",
      "price": 116,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对"
    },
    {
      "name": "盐",
      "category": "半成品",
      "tier": 0,
      "group": "磨坊",
      "price": 1,
      "basis": "原价",
      "confidence": "高",
      "source": "rec_screen",
      "alias": [],
      "note": "用户提供原价"
    },
    {
      "name": "软绒围巾",
      "category": "成品",
      "tier": 0,
      "group": "纺织",
      "price": 38,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对"
    },
    {
      "name": "轻羽冠",
      "category": "成品",
      "tier": 0,
      "group": "手工",
      "price": 208,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对"
    },
    {
      "name": "迷你狼神石俑",
      "category": "成品",
      "tier": 0,
      "group": "手工",
      "price": 88,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对"
    },
    {
      "name": "雕花首饰盒",
      "category": "成品",
      "tier": 0,
      "group": "手工",
      "price": 200,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对"
    },
    {
      "name": "优质大块头炭烤肉",
      "category": "成品",
      "tier": 2,
      "group": "烹饪",
      "price": 69,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对；94 为涨后价，index 箭头确认"
    },
    {
      "name": "优质蜜汁新月薯",
      "category": "成品",
      "tier": 2,
      "group": "烹饪",
      "price": 94,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对；127 为涨后价，index 箭头确认"
    },
    {
      "name": "普通浓郁茄汁烩面",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 612,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对"
    },
    {
      "name": "普通金麦面包",
      "category": "成品",
      "tier": 1,
      "group": "烹饪",
      "price": 135,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对"
    },
    {
      "name": "云棉",
      "category": "原材料",
      "tier": 0,
      "group": "作物",
      "price": 8,
      "basis": "原价",
      "confidence": "高",
      "source": "user",
      "alias": [],
      "note": "用户提供原价"
    },
    {
      "name": "皮制加多利摆件",
      "category": "成品",
      "tier": 0,
      "group": "手工",
      "price": 72,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面"
    }
  ],
  "recipes": [
    {
      "product": "云棉布",
      "ingredient": "云棉",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "优质大块头炭烤肉",
      "ingredient": "新月薯",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "优质大块头炭烤肉",
      "ingredient": "新鲜的兽肉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "优质蜜汁新月薯",
      "ingredient": "新月薯",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "优质蜜汁新月薯",
      "ingredient": "蜜汁",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "凝质晶球",
      "ingredient": "蓝晶",
      "qty": 5,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "坚岩砖",
      "ingredient": "坚岩",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "密文环饰",
      "ingredient": "密文轮盘",
      "qty": 5,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "密文环饰",
      "ingredient": "软木",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "尘石砖",
      "ingredient": "尘石",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "斑斓羽冠",
      "ingredient": "斑斓飞羽",
      "qty": 5,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通丰获恩典",
      "ingredient": "红茄酱",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通丰获恩典",
      "ingredient": "糖心包菜",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通丰获恩典",
      "ingredient": "新鲜的禽肉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通丰获恩典",
      "ingredient": "金麦面粉",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通南瓜杰克蛋糕",
      "ingredient": "金麦面粉",
      "qty": 72,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通南瓜杰克蛋糕",
      "ingredient": "玉米粉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通南瓜杰克蛋糕",
      "ingredient": "新鲜的蛋",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通南瓜杰克蛋糕",
      "ingredient": "金沙南瓜",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通卷卷蛋饼",
      "ingredient": "金麦面粉",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通卷卷蛋饼",
      "ingredient": "盐",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通卷卷蛋饼",
      "ingredient": "新鲜的蛋",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通友爱团子",
      "ingredient": "金麦",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通友爱团子",
      "ingredient": "醇厚的奶",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通双色派派糖",
      "ingredient": "金沙南瓜",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通双色派派糖",
      "ingredient": "水灵瓜",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通双色派派糖",
      "ingredient": "白糖",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通双色派派糖",
      "ingredient": "派派",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通圆滚滚南瓜包",
      "ingredient": "金沙南瓜",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通圆滚滚南瓜包",
      "ingredient": "玉米粉",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通圆滚滚南瓜包",
      "ingredient": "新鲜的兽肉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通圆滚滚南瓜包",
      "ingredient": "醇厚的奶",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通夏露露风味烤串",
      "ingredient": "狼椒粉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通夏露露风味烤串",
      "ingredient": "蜜汁",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通夏露露风味烤串",
      "ingredient": "新鲜的兽肉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通奶香薯泥",
      "ingredient": "新月薯泥",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通奶香薯泥",
      "ingredient": "醇厚的奶",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通小份波波饼",
      "ingredient": "金麦",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通幸运甜糕",
      "ingredient": "玉米粉",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通幸运甜糕",
      "ingredient": "糖心包菜",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通幸运甜糕",
      "ingredient": "白糖",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通惊奇爆谷",
      "ingredient": "丰盈玉米",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通新月炖肉",
      "ingredient": "新月薯泥",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通新月炖肉",
      "ingredient": "新鲜的兽肉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通新月薯泥",
      "ingredient": "新月薯",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通星临者素肉丸",
      "ingredient": "新月薯",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通星临者素肉丸",
      "ingredient": "红茄",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通星临者素肉丸",
      "ingredient": "狼椒",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通汁汁炖肉",
      "ingredient": "狼椒粉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通汁汁炖肉",
      "ingredient": "新鲜的兽肉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通汁汁炖肉",
      "ingredient": "飞燕花",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通派派粉",
      "ingredient": "派派",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通派派酥",
      "ingredient": "派派",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通派派酥",
      "ingredient": "金麦面粉",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通派派酥",
      "ingredient": "白糖",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通浓郁茄汁烩面",
      "ingredient": "红茄酱",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通浓郁茄汁烩面",
      "ingredient": "金麦面粉",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通浓郁茄汁烩面",
      "ingredient": "醇厚的奶",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通浓郁茄汁烩面",
      "ingredient": "飞燕花",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通浮浮云朵糖",
      "ingredient": "水灵瓜",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通浮浮云朵糖",
      "ingredient": "白糖",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通清爽沙拉",
      "ingredient": "糖心包菜",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通清爽沙拉",
      "ingredient": "白糖",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通火辣辣辣红果",
      "ingredient": "狼椒",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通火辣辣辣红果",
      "ingredient": "狼椒粉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通火辣辣辣红果",
      "ingredient": "蜜汁",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通火辣辣辣红果",
      "ingredient": "红果",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通狼椒粉",
      "ingredient": "狼椒",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通狼牙月薯",
      "ingredient": "狼椒粉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通狼牙月薯",
      "ingredient": "新月薯",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通玉米煎饼",
      "ingredient": "金麦",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通玉米煎饼",
      "ingredient": "丰盈玉米",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通玉米粉",
      "ingredient": "丰盈玉米",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通珍珠薯泥",
      "ingredient": "玉米粉",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通珍珠薯泥",
      "ingredient": "新月薯泥",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通珍珠薯泥",
      "ingredient": "醇厚的奶",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通璐璐卡营养餐",
      "ingredient": "脆心红萝",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通璐璐卡营养餐",
      "ingredient": "新鲜的兽肉",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通璐璐卡营养餐",
      "ingredient": "红果",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通甘味酱菜",
      "ingredient": "脆心红萝",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通甘味酱菜",
      "ingredient": "白糖",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通禽肉卷饼",
      "ingredient": "丰盈玉米",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通禽肉卷饼",
      "ingredient": "新鲜的禽肉",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通秋日田园派",
      "ingredient": "金沙南瓜",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通秋日田园派",
      "ingredient": "金麦面粉",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通秋日田园派",
      "ingredient": "白糖",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通红烩肉排",
      "ingredient": "红茄酱",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通红烩肉排",
      "ingredient": "新鲜的兽肉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通红茄汁",
      "ingredient": "红茄酱",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通红茄汁",
      "ingredient": "狼椒粉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通红茄汁",
      "ingredient": "白糖",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通红茄蜜",
      "ingredient": "红茄",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通红茄蜜",
      "ingredient": "蜜汁",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通红茄酱",
      "ingredient": "红茄",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通红萝排骨汤",
      "ingredient": "脆心红萝",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通红萝排骨汤",
      "ingredient": "醇厚的奶",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通红萝排骨汤",
      "ingredient": "新鲜的兽肉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通茄红肉丸",
      "ingredient": "红茄酱",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通茄红肉丸",
      "ingredient": "糖心包菜",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通茄红肉丸",
      "ingredient": "新鲜的兽肉",
      "qty": 5,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通茄红肉丸",
      "ingredient": "盐",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通蛋烧满味",
      "ingredient": "金麦面粉",
      "qty": 72,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通蛋烧满味",
      "ingredient": "红茄",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通蛋烧满味",
      "ingredient": "飞燕花",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通蛋烧满味",
      "ingredient": "新鲜的蛋",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通谷仓满溢",
      "ingredient": "金麦",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通谷仓满溢",
      "ingredient": "丰盈玉米",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通谷仓满溢",
      "ingredient": "金沙南瓜",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通谷仓满溢",
      "ingredient": "新月薯",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通跑得快",
      "ingredient": "狼椒粉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通跑得快",
      "ingredient": "新鲜的禽肉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通跑得快",
      "ingredient": "蜜汁",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通金麦面包",
      "ingredient": "金麦面粉",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通金麦面粉",
      "ingredient": "金麦",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通隔夜金麦",
      "ingredient": "金麦",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通隔夜金麦",
      "ingredient": "派派粉",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通隔夜金麦",
      "ingredient": "醇厚的奶",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通风拂麦田",
      "ingredient": "糖心包菜",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通风拂麦田",
      "ingredient": "玉米粉",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通风拂麦田",
      "ingredient": "新鲜的兽肉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "月麻布",
      "ingredient": "岚灵花",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "木炭",
      "ingredient": "软木",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "森镜木鼓",
      "ingredient": "软木板",
      "qty": 5,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "森镜木鼓",
      "ingredient": "粗糙皮革",
      "qty": 5,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "浮音风铃",
      "ingredient": "风铜锭",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "璐璐卡爱心药膳（改）",
      "ingredient": "苦阳果",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "璐璐卡爱心药膳（改）",
      "ingredient": "汁石",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "皮制加多利摆件",
      "ingredient": "粗糙皮革",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "盐",
      "ingredient": "尘石",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "粗糙皮革",
      "ingredient": "破损的兽皮",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "精皮革",
      "ingredient": "完整的兽皮",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "苗鸡木雕",
      "ingredient": "软木板",
      "qty": 5,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "软木板",
      "ingredient": "软木",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "软绒围巾",
      "ingredient": "细密软绒",
      "qty": 5,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "轻羽冠",
      "ingredient": "青铜锭",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "迷你狼神石俑",
      "ingredient": "尘石砖",
      "qty": 5,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "金红蜜语",
      "ingredient": "红果",
      "qty": 10,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "金红蜜语",
      "ingredient": "金露花",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "金红蜜语",
      "ingredient": "蜜汁",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "镜铁锭",
      "ingredient": "镜铁矿",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "镜铁锭",
      "ingredient": "木炭",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "雕花首饰盒",
      "ingredient": "尘石砖",
      "qty": 5,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "雕花首饰盒",
      "ingredient": "软木板",
      "qty": 5,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "青铜锭",
      "ingredient": "闪锡矿",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "青铜锭",
      "ingredient": "木炭",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "青铜锭",
      "ingredient": "风铜矿",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "风铜锭",
      "ingredient": "风铜矿",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "风铜锭",
      "ingredient": "木炭",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    }
  ]
};
});
