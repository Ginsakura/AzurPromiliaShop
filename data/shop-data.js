/* 由 build.py 自动生成，请勿手改；改数据请编辑 data/items.csv、data/recipes.csv */
;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.SHOP_DATA = factory(); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  return {
  "meta": {
    "builtAt": "2026-11-28 23:46",
    "source": "data/items.csv + data/recipes.csv",
    "itemCount": 34,
    "recipeCount": 3,
    "warnings": [
      "「普通派派粉」是半成品但缺配方（无法计算成本）",
      "「普通新月薯泥」是半成品但缺配方（无法计算成本）",
      "「优质新月薯泥」是半成品但缺配方（无法计算成本）",
      "「普通金麦面粉」是半成品但缺配方（无法计算成本）",
      "「普通红茄酱」是半成品但缺配方（无法计算成本）",
      "「金麦」缺价格",
      "「玉米」缺价格",
      "「普通甘味酱菜」是成品但缺配方（无法计算成本）",
      "「普通红萝排骨汤」是成品但缺配方（无法计算成本）",
      "「普通璐璐卡营养餐」是成品但缺配方（无法计算成本）",
      "「普通小份波波饼」是成品但缺配方（无法计算成本）",
      "「普通惊奇爆谷」是成品但缺配方（无法计算成本）",
      "「普通浮浮云朵糖」是成品但缺配方（无法计算成本）",
      "「普通蜜汁新月薯」是成品但缺配方（无法计算成本）",
      "「普通红茄蜜」是成品但缺配方（无法计算成本）",
      "「普通禽肉卷饼」是成品但缺配方（无法计算成本）",
      "「普通大块头炭烤肉」是成品但缺配方（无法计算成本）",
      "「风铜矿」缺价格"
    ]
  },
  "config": {
    "title": "集市利润台",
    "subtitle": "蓝色星原 · 旅谣  ·  售价 / 成本 实时比值",
    "riseRate": 0.35,
    "defaultRisenGroups": [
      "脆心红萝",
      "派派",
      "木"
    ],
    "presets": [
      {
        "name": "今日行情",
        "groups": [
          "脆心红萝",
          "派派",
          "木"
        ]
      },
      {
        "name": "明日预告",
        "groups": [
          "新月薯",
          "糖心包菜",
          "皮"
        ]
      }
    ],
    "tierPrefixes": [
      "普通",
      "优质",
      "卓越",
      "稀有",
      "传说"
    ]
  },
  "items": [
    {
      "name": "普通脆心红萝",
      "category": "原材料",
      "tier": 1,
      "group": "脆心红萝",
      "price": 9,
      "basis": "涨后",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "优质脆心红萝",
      "category": "原材料",
      "tier": 2,
      "group": "脆心红萝",
      "price": 10,
      "basis": "涨后",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "卓越脆心红萝",
      "category": "原材料",
      "tier": 3,
      "group": "脆心红萝",
      "price": 13,
      "basis": "涨后",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "普通派派",
      "category": "原材料",
      "tier": 1,
      "group": "派派",
      "price": 17,
      "basis": "涨后",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "优质派派",
      "category": "原材料",
      "tier": 2,
      "group": "派派",
      "price": 19,
      "basis": "涨后",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "普通派派粉",
      "category": "半成品",
      "tier": 1,
      "group": "派派",
      "price": 73,
      "basis": "涨后",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "普通新月薯泥",
      "category": "半成品",
      "tier": 1,
      "group": "新月薯",
      "price": 36,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "优质新月薯泥",
      "category": "半成品",
      "tier": 2,
      "group": "新月薯",
      "price": 45,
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
      "group": "金麦",
      "price": 9,
      "basis": "原价",
      "confidence": "中",
      "source": "bag_food_a",
      "alias": [],
      "note": "卡片底部被裁，价格读到9"
    },
    {
      "name": "普通红茄酱",
      "category": "半成品",
      "tier": 1,
      "group": "红茄",
      "price": 72,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "金麦",
      "category": "原材料",
      "tier": 0,
      "group": "金麦",
      "price": null,
      "basis": "未知",
      "confidence": "低",
      "source": "rec_corn",
      "alias": [
        "麦穗",
        "小麦"
      ],
      "note": "配方图图标辨识，原价待补"
    },
    {
      "name": "玉米",
      "category": "原材料",
      "tier": 0,
      "group": "玉米",
      "price": null,
      "basis": "未知",
      "confidence": "低",
      "source": "rec_corn",
      "alias": [],
      "note": "配方图图标辨识，原价待补"
    },
    {
      "name": "普通玉米煎饼",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "price": 83,
      "basis": "原价",
      "confidence": "高",
      "source": "rec_corn",
      "alias": [],
      "note": "配方界面售价"
    },
    {
      "name": "普通甘味酱菜",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "price": 115,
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
      "group": "料理",
      "price": 110,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通璐璐卡营养餐",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "price": 63,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通小份波波饼",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "price": 18,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通惊奇爆谷",
      "category": "成品",
      "tier": 1,
      "group": "料理",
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
      "name": "普通浮浮云朵糖",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "price": 150,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通蜜汁新月薯",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "price": 76,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通红茄蜜",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "price": 76,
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
      "group": "料理",
      "price": 48,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "普通大块头炭烤肉",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "price": 60,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "软木板",
      "category": "原材料",
      "tier": 0,
      "group": "木",
      "price": 7,
      "basis": "涨后",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [
        "木板"
      ],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "木炭",
      "category": "原材料",
      "tier": 0,
      "group": "木",
      "price": 2,
      "basis": "涨后",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "软木",
      "category": "原材料",
      "tier": 0,
      "group": "木",
      "price": 2,
      "basis": "涨后",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补"
    },
    {
      "name": "尘石砖",
      "category": "原材料",
      "tier": 0,
      "group": "石",
      "price": 5,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "无徽标，视为原价"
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
      "name": "风铜锭",
      "category": "原材料",
      "tier": 0,
      "group": "风铜",
      "price": 11,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "风铜矿",
      "category": "原材料",
      "tier": 0,
      "group": "风铜",
      "price": null,
      "basis": "未知",
      "confidence": "低",
      "source": "bag_mat",
      "alias": [],
      "note": "卡片被裁，价格未读全"
    },
    {
      "name": "青铜锭",
      "category": "原材料",
      "tier": 0,
      "group": "青铜",
      "price": 13,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "无徽标，视为原价"
    },
    {
      "name": "镜铁锭",
      "category": "原材料",
      "tier": 0,
      "group": "镜铁",
      "price": 16,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "无徽标，视为原价"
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
      "name": "苗鸡木雕",
      "category": "成品",
      "tier": 0,
      "group": "木",
      "price": 119,
      "basis": "原价",
      "confidence": "高",
      "source": "rec_wood",
      "alias": [],
      "note": "配方界面售价"
    }
  ],
  "recipes": [
    {
      "product": "普通玉米煎饼",
      "ingredient": "金麦",
      "qty": 6,
      "confidence": "低",
      "note": "配方图图标辨识为麦穗类"
    },
    {
      "product": "普通玉米煎饼",
      "ingredient": "玉米",
      "qty": 6,
      "confidence": "低",
      "note": "配方图图标辨识为玉米"
    },
    {
      "product": "苗鸡木雕",
      "ingredient": "软木板",
      "qty": 5,
      "confidence": "中",
      "note": "配方图标注“木板”，按软木板对上"
    }
  ]
};
});
