/* 由 build.py 自动生成，请勿手改；改数据请编辑 data/items.csv、data/recipes.csv */
;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.SHOP_DATA = factory(); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  return {
  "meta": {
    "builtAt": "2026-11-30 18:26",
    "source": "data/items.csv + data/recipes.csv",
    "itemCount": 186,
    "recipeCount": 153,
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
    "starOverride": {
      "金麦面粉": [
        1.0,
        1.5556,
        2.0,
        2.5556,
        3.0
      ],
      "金麦面包": [
        1.0,
        1.5556,
        2.0,
        2.5556,
        3.0
      ],
      "卷卷蛋饼": [
        1.0,
        1.5357,
        1.9643,
        2.5,
        2.9286
      ],
      "派派酥": [
        1.0,
        1.3302,
        1.7075,
        2.2264,
        2.6981
      ],
      "秋日田园派": [
        1.0,
        1.3523,
        1.7215,
        2.2416,
        2.7114
      ],
      "狼椒粉": [
        1.0,
        1.1667,
        1.5,
        2.0,
        2.5
      ],
      "红茄酱": [
        1.0,
        1.1944,
        1.5,
        2.0,
        2.5
      ],
      "玉米粉": [
        1.0,
        1.2778,
        1.5,
        2.0,
        2.5
      ],
      "派派粉": [
        1.0,
        1.1667,
        1.5,
        2.0,
        2.5
      ],
      "新月薯泥": [
        1.0,
        1.25,
        1.5,
        2.0,
        2.5
      ]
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
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 45,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/优质新月薯泥.png"
    },
    {
      "name": "普通新月薯泥",
      "category": "半成品",
      "tier": 1,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 36,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [
        "土豆泥",
        "薯泥"
      ],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/普通新月薯泥.png"
    },
    {
      "name": "普通派派粉",
      "category": "半成品",
      "tier": 1,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 54,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [
        "派派果粉",
        "派粉"
      ],
      "note": "背包标价含35%徽标，原价待补；73 为涨后价",
      "icon": "data/avatars/普通派派粉.png"
    },
    {
      "name": "普通红茄酱",
      "category": "半成品",
      "tier": 1,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 72,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [
        "番茄酱",
        "茄酱"
      ],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/普通红茄酱.png"
    },
    {
      "name": "普通金麦面粉",
      "category": "半成品",
      "tier": 1,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 9,
      "basis": "原价",
      "confidence": "中",
      "source": "bag_food_a",
      "alias": [
        "面粉",
        "面",
        "小麦粉",
        "金麦粉"
      ],
      "note": "卡片底部被裁，价格读到9",
      "icon": "data/avatars/普通金麦面粉.png"
    },
    {
      "name": "优质丰盈玉米",
      "category": "原材料",
      "tier": 2,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 5,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/优质丰盈玉米.png"
    },
    {
      "name": "优质新月薯",
      "category": "原材料",
      "tier": 2,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/优质新月薯.png"
    },
    {
      "name": "优质水灵瓜",
      "category": "原材料",
      "tier": 2,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 38,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/优质水灵瓜.png"
    },
    {
      "name": "优质派派",
      "category": "原材料",
      "tier": 2,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 14,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补",
      "icon": "data/avatars/优质派派.png"
    },
    {
      "name": "优质狼椒",
      "category": "原材料",
      "tier": 2,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 14,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/优质狼椒.png"
    },
    {
      "name": "优质糖心包菜",
      "category": "原材料",
      "tier": 2,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/优质糖心包菜.png"
    },
    {
      "name": "优质红茄",
      "category": "原材料",
      "tier": 2,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 19,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/优质红茄.png"
    },
    {
      "name": "优质脆心红萝",
      "category": "原材料",
      "tier": 2,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 7,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补",
      "icon": "data/avatars/优质脆心红萝.png"
    },
    {
      "name": "优质金麦",
      "category": "原材料",
      "tier": 2,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/优质金麦.png"
    },
    {
      "name": "元素凝质",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "凝质"
      ],
      "note": "",
      "icon": "data/avatars/元素凝质.png"
    },
    {
      "name": "兽灵之角",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "兽角"
      ],
      "note": "",
      "icon": "data/avatars/兽灵之角.png"
    },
    {
      "name": "凝形晶核",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "晶核"
      ],
      "note": "",
      "icon": "data/avatars/凝形晶核.png"
    },
    {
      "name": "加杜莲",
      "category": "原材料",
      "tier": 0,
      "group": "花卉",
      "station": "",
      "kind": "",
      "price": 5,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "莲花"
      ],
      "note": "",
      "icon": "data/avatars/加杜莲.png"
    },
    {
      "name": "卓越丰盈玉米",
      "category": "原材料",
      "tier": 3,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 6,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/卓越丰盈玉米.png"
    },
    {
      "name": "卓越新月薯",
      "category": "原材料",
      "tier": 3,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 12,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 17 含35%",
      "icon": "data/avatars/卓越新月薯.png"
    },
    {
      "name": "卓越糖心包菜",
      "category": "原材料",
      "tier": 3,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 12,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 17 含35%",
      "icon": "data/avatars/卓越糖心包菜.png"
    },
    {
      "name": "卓越红茄",
      "category": "原材料",
      "tier": 3,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 24,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/卓越红茄.png"
    },
    {
      "name": "卓越脆心红萝",
      "category": "原材料",
      "tier": 3,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 9,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补",
      "icon": "data/avatars/卓越脆心红萝.png"
    },
    {
      "name": "卓越金麦",
      "category": "原材料",
      "tier": 3,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 4,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/卓越金麦.png"
    },
    {
      "name": "坚岩",
      "category": "原材料",
      "tier": 0,
      "group": "石材",
      "station": "",
      "kind": "",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "岩石",
        "石头"
      ],
      "note": "",
      "icon": "data/avatars/坚岩.png"
    },
    {
      "name": "坚岩砖",
      "category": "半成品",
      "tier": 0,
      "group": "矿石制品",
      "station": "熔炉",
      "kind": "",
      "price": 11,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/坚岩砖.png"
    },
    {
      "name": "完整的兽皮",
      "category": "原材料",
      "tier": 0,
      "group": "皮",
      "station": "",
      "kind": "",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "兽皮",
        "皮革"
      ],
      "note": "截图标价 5 含35%",
      "icon": "data/avatars/完整的兽皮.png"
    },
    {
      "name": "密文轮盘",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "轮盘"
      ],
      "note": "",
      "icon": "data/avatars/密文轮盘.png"
    },
    {
      "name": "尘石",
      "category": "原材料",
      "tier": 0,
      "group": "石材",
      "station": "",
      "kind": "",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "尘土",
        "石粉"
      ],
      "note": "",
      "icon": "data/avatars/尘石.png"
    },
    {
      "name": "尘石砖",
      "category": "半成品",
      "tier": 0,
      "group": "矿石制品",
      "station": "熔炉",
      "kind": "",
      "price": 5,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/尘石砖.png"
    },
    {
      "name": "岚灵花",
      "category": "原材料",
      "tier": 0,
      "group": "花卉",
      "station": "",
      "kind": "",
      "price": 5,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "兰花"
      ],
      "note": "",
      "icon": "data/avatars/岚灵花.png"
    },
    {
      "name": "幽光鳞片",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "鳞片"
      ],
      "note": "",
      "icon": "data/avatars/幽光鳞片.png"
    },
    {
      "name": "斑斓飞羽",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "羽毛"
      ],
      "note": "",
      "icon": "data/avatars/斑斓飞羽.png"
    },
    {
      "name": "新鲜的兽肉",
      "category": "原材料",
      "tier": 0,
      "group": "肉蛋奶",
      "station": "",
      "kind": "",
      "price": 5,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "兽肉",
        "肉"
      ],
      "note": "",
      "icon": "data/avatars/新鲜的兽肉.png"
    },
    {
      "name": "新鲜的禽肉",
      "category": "原材料",
      "tier": 0,
      "group": "肉蛋奶",
      "station": "",
      "kind": "",
      "price": 5,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "禽肉",
        "鸡肉"
      ],
      "note": "",
      "icon": "data/avatars/新鲜的禽肉.png"
    },
    {
      "name": "新鲜的蛋",
      "category": "原材料",
      "tier": 0,
      "group": "肉蛋奶",
      "station": "",
      "kind": "",
      "price": 1,
      "basis": "原价",
      "confidence": "高",
      "source": "tempdir",
      "alias": [
        "蛋",
        "鸡蛋"
      ],
      "note": "用户提供原价",
      "icon": "data/avatars/新鲜的蛋.png"
    },
    {
      "name": "星质原液",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "星质"
      ],
      "note": "",
      "icon": "data/avatars/星质原液.png"
    },
    {
      "name": "普通丰盈玉米",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 4,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "玉米",
        "苞米"
      ],
      "note": "",
      "icon": "data/avatars/普通丰盈玉米.png"
    },
    {
      "name": "普通新月薯",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 8,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "土豆",
        "马铃薯",
        "薯"
      ],
      "note": "截图标价 11 含35%",
      "icon": "data/avatars/普通新月薯.png"
    },
    {
      "name": "普通水灵瓜",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 32,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "西瓜",
        "瓜"
      ],
      "note": "",
      "icon": "data/avatars/普通水灵瓜.png"
    },
    {
      "name": "普通派派",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 12,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [
        "派派果"
      ],
      "note": "背包标价含35%徽标，原价待补",
      "icon": "data/avatars/普通派派.png"
    },
    {
      "name": "普通狼椒",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 12,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "辣椒",
        "椒"
      ],
      "note": "",
      "icon": "data/avatars/普通狼椒.png"
    },
    {
      "name": "普通狼椒粉",
      "category": "半成品",
      "tier": 1,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 54,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "辣椒粉",
        "椒粉"
      ],
      "note": "",
      "icon": "data/avatars/普通狼椒粉.png"
    },
    {
      "name": "普通玉米粉",
      "category": "半成品",
      "tier": 1,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 18,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "玉米面",
        "棒子面"
      ],
      "note": "",
      "icon": "data/avatars/普通玉米粉.png"
    },
    {
      "name": "普通糖心包菜",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 8,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "包菜",
        "卷心菜"
      ],
      "note": "截图标价 11 含35%",
      "icon": "data/avatars/普通糖心包菜.png"
    },
    {
      "name": "普通红茄",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 16,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "番茄",
        "西红柿"
      ],
      "note": "",
      "icon": "data/avatars/普通红茄.png"
    },
    {
      "name": "普通脆心红萝",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 6,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_a",
      "alias": [
        "胡萝卜",
        "红萝卜"
      ],
      "note": "背包标价含35%徽标，原价待补",
      "icon": "data/avatars/普通脆心红萝.png"
    },
    {
      "name": "普通金沙南瓜",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 32,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "南瓜"
      ],
      "note": "",
      "icon": "data/avatars/普通金沙南瓜.png"
    },
    {
      "name": "普通金麦",
      "category": "原材料",
      "tier": 1,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 2,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "小麦",
        "麦子",
        "麦"
      ],
      "note": "",
      "icon": "data/avatars/普通金麦.png"
    },
    {
      "name": "月麻布",
      "category": "成品",
      "tier": 0,
      "group": "织物和皮革",
      "station": "纺织",
      "kind": "",
      "price": 27,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/月麻布.png"
    },
    {
      "name": "木炭",
      "category": "半成品",
      "tier": 0,
      "group": "矿石制品",
      "station": "熔炉",
      "kind": "",
      "price": 1,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "背包标价含35%徽标，原价待补",
      "icon": "data/avatars/木炭.png"
    },
    {
      "name": "本质之砂",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "砂",
        "沙子"
      ],
      "note": "",
      "icon": "data/avatars/本质之砂.png"
    },
    {
      "name": "森镜木鼓",
      "category": "成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 200,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 270 含35%",
      "icon": "data/avatars/森镜木鼓.png"
    },
    {
      "name": "焰光石原石",
      "category": "原材料",
      "tier": 0,
      "group": "矿物",
      "station": "",
      "kind": "",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "焰光石",
        "火石"
      ],
      "note": "",
      "icon": "data/avatars/焰光石原石.png"
    },
    {
      "name": "白糖",
      "category": "原材料",
      "tier": 0,
      "group": "食材",
      "station": "",
      "kind": "",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "糖",
        "砂糖"
      ],
      "note": "；与模板 #02 对齐",
      "icon": "data/avatars/白糖.png"
    },
    {
      "name": "破损的兽皮",
      "category": "原材料",
      "tier": 0,
      "group": "皮",
      "station": "",
      "kind": "",
      "price": 1,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [
        "破皮",
        "碎皮"
      ],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/破损的兽皮.png"
    },
    {
      "name": "移形软壳",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "软壳"
      ],
      "note": "",
      "icon": "data/avatars/移形软壳.png"
    },
    {
      "name": "空脉叶片",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "叶片",
        "叶子"
      ],
      "note": "",
      "icon": "data/avatars/空脉叶片.png"
    },
    {
      "name": "粗糙皮革",
      "category": "半成品",
      "tier": 0,
      "group": "织物和皮革",
      "station": "制革",
      "kind": "",
      "price": 5,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 7 含35%",
      "icon": "data/avatars/粗糙皮革.png"
    },
    {
      "name": "精鞣皮革",
      "category": "半成品",
      "tier": 0,
      "group": "织物和皮革",
      "station": "制革",
      "kind": "",
      "price": 11,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "精皮革"
      ],
      "note": "截图标价 15 含35%",
      "icon": "data/avatars/精鞣皮革.png"
    },
    {
      "name": "纤维",
      "category": "原材料",
      "tier": 0,
      "group": "木材",
      "station": "",
      "kind": "",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "纤维束"
      ],
      "note": "",
      "icon": "data/avatars/纤维.png"
    },
    {
      "name": "细密软绒",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "软绒",
        "绒毛"
      ],
      "note": "",
      "icon": "data/avatars/细密软绒.png"
    },
    {
      "name": "耀目的丰盈玉米",
      "category": "原材料",
      "tier": 0,
      "group": "黄金作物",
      "station": "",
      "kind": "",
      "price": 1400,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/耀目的丰盈玉米.png"
    },
    {
      "name": "耀目的金麦",
      "category": "原材料",
      "tier": 0,
      "group": "黄金作物",
      "station": "",
      "kind": "",
      "price": 700,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/耀目的金麦.png"
    },
    {
      "name": "苔覆土壤",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "苔藓",
        "土壤"
      ],
      "note": "",
      "icon": "data/avatars/苔覆土壤.png"
    },
    {
      "name": "蓝晶",
      "category": "原材料",
      "tier": 0,
      "group": "矿物",
      "station": "",
      "kind": "",
      "price": 80,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "蓝晶石",
        "水晶"
      ],
      "note": "",
      "icon": "data/avatars/蓝晶.png"
    },
    {
      "name": "蜜汁",
      "category": "原材料",
      "tier": 0,
      "group": "食材",
      "station": "",
      "kind": "",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "蜂蜜",
        "蜜"
      ],
      "note": "",
      "icon": "data/avatars/蜜汁.png"
    },
    {
      "name": "软木",
      "category": "原材料",
      "tier": 0,
      "group": "木材",
      "station": "",
      "kind": "",
      "price": 1,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [
        "软木块"
      ],
      "note": "背包标价含35%徽标，原价待补",
      "icon": "data/avatars/软木.png"
    },
    {
      "name": "软木板",
      "category": "半成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 5,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [
        "木板"
      ],
      "note": "背包标价含35%徽标，原价待补",
      "icon": "data/avatars/软木板.png"
    },
    {
      "name": "遗落旧蜕",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "蜕壳"
      ],
      "note": "",
      "icon": "data/avatars/遗落旧蜕.png"
    },
    {
      "name": "醇厚的奶",
      "category": "原材料",
      "tier": 0,
      "group": "肉蛋奶",
      "station": "",
      "kind": "",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "牛奶",
        "奶"
      ],
      "note": "",
      "icon": "data/avatars/醇厚的奶.png"
    },
    {
      "name": "金露花",
      "category": "原材料",
      "tier": 0,
      "group": "花卉",
      "station": "",
      "kind": "",
      "price": 5,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "金露"
      ],
      "note": "",
      "icon": "data/avatars/金露花.png"
    },
    {
      "name": "锋锐利喙",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "鸟喙"
      ],
      "note": "",
      "icon": "data/avatars/锋锐利喙.png"
    },
    {
      "name": "镜铁矿",
      "category": "原材料",
      "tier": 0,
      "group": "矿物",
      "station": "",
      "kind": "",
      "price": 4,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "铁矿"
      ],
      "note": "",
      "icon": "data/avatars/镜铁矿.png"
    },
    {
      "name": "镜铁锭",
      "category": "半成品",
      "tier": 0,
      "group": "矿石制品",
      "station": "熔炉",
      "kind": "",
      "price": 16,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/镜铁锭.png"
    },
    {
      "name": "闪锡矿",
      "category": "原材料",
      "tier": 0,
      "group": "矿物",
      "station": "",
      "kind": "",
      "price": 3,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "锡矿"
      ],
      "note": "",
      "icon": "data/avatars/闪锡矿.png"
    },
    {
      "name": "青铜锭",
      "category": "半成品",
      "tier": 0,
      "group": "矿石制品",
      "station": "熔炉",
      "kind": "",
      "price": 13,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/青铜锭.png"
    },
    {
      "name": "顺滑凝脂",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "凝脂"
      ],
      "note": "",
      "icon": "data/avatars/顺滑凝脂.png"
    },
    {
      "name": "风铜矿",
      "category": "原材料",
      "tier": 0,
      "group": "矿物",
      "station": "",
      "kind": "",
      "price": 2,
      "basis": "原价",
      "confidence": "低",
      "source": "bag_mat",
      "alias": [
        "铜矿"
      ],
      "note": "卡片被裁，价格未读全",
      "icon": "data/avatars/风铜矿.png"
    },
    {
      "name": "风铜锭",
      "category": "半成品",
      "tier": 0,
      "group": "矿石制品",
      "station": "熔炉",
      "kind": "",
      "price": 11,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_mat",
      "alias": [],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/风铜锭.png"
    },
    {
      "name": "飞燕花",
      "category": "原材料",
      "tier": 0,
      "group": "花卉",
      "station": "",
      "kind": "",
      "price": 5,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "飞燕草"
      ],
      "note": "",
      "icon": "data/avatars/飞燕花.png"
    },
    {
      "name": "鳞光薄膜",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 10,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "薄膜"
      ],
      "note": "",
      "icon": "data/avatars/鳞光薄膜.png"
    },
    {
      "name": "黄玉",
      "category": "原材料",
      "tier": 0,
      "group": "矿物",
      "station": "",
      "kind": "",
      "price": 40,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "黄玉原石",
        "宝石"
      ],
      "note": "",
      "icon": "data/avatars/黄玉.png"
    },
    {
      "name": "优质友爱团子",
      "category": "成品",
      "tier": 2,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 30,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/优质友爱团子.png"
    },
    {
      "name": "优质浓郁茄汁烩面",
      "category": "成品",
      "tier": 2,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 786,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/优质浓郁茄汁烩面.png"
    },
    {
      "name": "优质金麦面包",
      "category": "成品",
      "tier": 2,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 210,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/优质金麦面包.png"
    },
    {
      "name": "斑红菇",
      "category": "原材料",
      "tier": 0,
      "group": "食材",
      "station": "",
      "kind": "",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "蘑菇",
        "红菇"
      ],
      "note": "",
      "icon": "data/avatars/斑红菇.png"
    },
    {
      "name": "普通卷卷蛋饼",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 140,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/普通卷卷蛋饼.png"
    },
    {
      "name": "普通友爱团子",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 21,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/普通友爱团子.png"
    },
    {
      "name": "普通夏露露风味烤串",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 298,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/普通夏露露风味烤串.png"
    },
    {
      "name": "普通大块头炭烤肉",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 60,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/普通大块头炭烤肉.png"
    },
    {
      "name": "普通奶香薯泥",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 365,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 493 含35%",
      "icon": "data/avatars/普通奶香薯泥.png"
    },
    {
      "name": "普通小份波波饼",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 18,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/普通小份波波饼.png"
    },
    {
      "name": "普通幸运甜糕",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 313,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 423 含35%",
      "icon": "data/avatars/普通幸运甜糕.png"
    },
    {
      "name": "普通惊奇爆谷",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 55,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [
        "爆米花"
      ],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/普通惊奇爆谷.png"
    },
    {
      "name": "普通新月炖肉",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 385,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 520 含35%",
      "icon": "data/avatars/普通新月炖肉.png"
    },
    {
      "name": "普通星临者素肉丸",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 83,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 113 含35%",
      "icon": "data/avatars/普通星临者素肉丸.png"
    },
    {
      "name": "普通汁汁炖肉",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 308,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/普通汁汁炖肉.png"
    },
    {
      "name": "普通派派酥",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 318,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/普通派派酥.png"
    },
    {
      "name": "普通浮浮云朵糖",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 150,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/普通浮浮云朵糖.png"
    },
    {
      "name": "普通清爽沙拉",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 113,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 153 含35%",
      "icon": "data/avatars/普通清爽沙拉.png"
    },
    {
      "name": "普通火辣辣辣红果",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 338,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/普通火辣辣辣红果.png"
    },
    {
      "name": "普通狼牙月薯",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 350,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/普通狼牙月薯.png"
    },
    {
      "name": "普通玉米煎饼",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 83,
      "basis": "原价",
      "confidence": "高",
      "source": "rec_corn",
      "alias": [],
      "note": "配方界面售价",
      "icon": "data/avatars/普通玉米煎饼.png"
    },
    {
      "name": "普通璐璐卡营养餐",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 46,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/普通璐璐卡营养餐.png"
    },
    {
      "name": "普通甘味酱菜",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 85,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/普通甘味酱菜.png"
    },
    {
      "name": "普通禽肉卷饼",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 48,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/普通禽肉卷饼.png"
    },
    {
      "name": "普通红烩肉排",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 385,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/普通红烩肉排.png"
    },
    {
      "name": "普通红茄汁",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 759,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/普通红茄汁.png"
    },
    {
      "name": "普通红茄蜜",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 76,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/普通红茄蜜.png"
    },
    {
      "name": "普通红萝排骨汤",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 81,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/普通红萝排骨汤.png"
    },
    {
      "name": "普通茄红肉丸",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 609,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 823 含35%",
      "icon": "data/avatars/普通茄红肉丸.png"
    },
    {
      "name": "普通蛋烧满味",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 303,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/普通蛋烧满味.png"
    },
    {
      "name": "普通蜜汁新月薯",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 76,
      "basis": "原价",
      "confidence": "高",
      "source": "bag_food_b",
      "alias": [],
      "note": "无徽标，视为原价",
      "icon": "data/avatars/普通蜜汁新月薯.png"
    },
    {
      "name": "普通跑得快",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 298,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/普通跑得快.png"
    },
    {
      "name": "普通隔夜金麦",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 160,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/普通隔夜金麦.png"
    },
    {
      "name": "普通风拂麦田",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 375,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "截图标价 507 含35%",
      "icon": "data/avatars/普通风拂麦田.png"
    },
    {
      "name": "桃荔子",
      "category": "原材料",
      "tier": 0,
      "group": "食材",
      "station": "",
      "kind": "",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "荔枝"
      ],
      "note": "",
      "icon": "data/avatars/桃荔子.png"
    },
    {
      "name": "汁石",
      "category": "原材料",
      "tier": 0,
      "group": "食材",
      "station": "",
      "kind": "",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "多汁石"
      ],
      "note": "",
      "icon": "data/avatars/汁石.png"
    },
    {
      "name": "清月果",
      "category": "原材料",
      "tier": 0,
      "group": "食材",
      "station": "",
      "kind": "",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "月果"
      ],
      "note": "",
      "icon": "data/avatars/清月果.png"
    },
    {
      "name": "璐璐卡爱心药膳（改）",
      "category": "成品",
      "tier": 0,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 14,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/璐璐卡爱心药膳（改）.png"
    },
    {
      "name": "红果",
      "category": "原材料",
      "tier": 0,
      "group": "食材",
      "station": "",
      "kind": "",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "苹果",
        "红苹果"
      ],
      "note": "",
      "icon": "data/avatars/红果.png"
    },
    {
      "name": "苗鸡木雕",
      "category": "成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 88,
      "basis": "原价",
      "confidence": "高",
      "source": "rec_wood",
      "alias": [],
      "note": "配方界面售价",
      "icon": "data/avatars/苗鸡木雕.png"
    },
    {
      "name": "苦阳果",
      "category": "原材料",
      "tier": 0,
      "group": "食材",
      "station": "",
      "kind": "",
      "price": 1,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [
        "苦果"
      ],
      "note": "",
      "icon": "data/avatars/苦阳果.png"
    },
    {
      "name": "金红蜜语",
      "category": "成品",
      "tier": 0,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 37,
      "basis": "原价",
      "confidence": "中",
      "source": "tempdir",
      "alias": [],
      "note": "",
      "icon": "data/avatars/金红蜜语.png"
    },
    {
      "name": "云棉布",
      "category": "成品",
      "tier": 0,
      "group": "织物和皮革",
      "station": "纺织",
      "kind": "",
      "price": 29,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "原价",
      "icon": "data/avatars/云棉布.png"
    },
    {
      "name": "凝质晶球",
      "category": "成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 38,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "原价",
      "icon": "data/avatars/凝质晶球.png"
    },
    {
      "name": "密文环饰",
      "category": "成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 41,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "原价",
      "icon": "data/avatars/密文环饰.png"
    },
    {
      "name": "斑斓羽冠",
      "category": "成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 38,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "原价",
      "icon": "data/avatars/斑斓羽冠.png"
    },
    {
      "name": "普通丰获恩典",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 666,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对；900 为涨后价，index 箭头确认",
      "icon": "data/avatars/普通丰获恩典.png"
    },
    {
      "name": "普通南瓜杰克蛋糕",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 357,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "原价",
      "icon": "data/avatars/普通南瓜杰克蛋糕.png"
    },
    {
      "name": "普通双色派派糖",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 352,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "原价",
      "icon": "data/avatars/普通双色派派糖.png"
    },
    {
      "name": "普通圆滚滚南瓜包",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 368,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "原价",
      "icon": "data/avatars/普通圆滚滚南瓜包.png"
    },
    {
      "name": "普通珍珠薯泥",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 975,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "原价",
      "icon": "data/avatars/普通珍珠薯泥.png"
    },
    {
      "name": "普通秋日田园派",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 298,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "原价",
      "icon": "data/avatars/普通秋日田园派.png"
    },
    {
      "name": "普通谷仓满溢",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 300,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对；405 为涨后价，index 箭头确认",
      "icon": "data/avatars/普通谷仓满溢.png"
    },
    {
      "name": "浮音风铃",
      "category": "成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 116,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "原价",
      "icon": "data/avatars/浮音风铃.png"
    },
    {
      "name": "盐",
      "category": "半成品",
      "tier": 0,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 1,
      "basis": "原价",
      "confidence": "高",
      "source": "rec_screen",
      "alias": [
        "食盐"
      ],
      "note": "用户提供原价",
      "icon": "data/avatars/盐.png"
    },
    {
      "name": "软绒围巾",
      "category": "成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 38,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "原价",
      "icon": "data/avatars/软绒围巾.png"
    },
    {
      "name": "轻羽冠",
      "category": "成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 208,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "原价",
      "icon": "data/avatars/轻羽冠.png"
    },
    {
      "name": "迷你狼神石俑",
      "category": "成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 88,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "原价",
      "icon": "data/avatars/迷你狼神石俑.png"
    },
    {
      "name": "雕花首饰盒",
      "category": "成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 200,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "原价",
      "icon": "data/avatars/雕花首饰盒.png"
    },
    {
      "name": "优质大块头炭烤肉",
      "category": "成品",
      "tier": 2,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 69,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "",
      "icon": "data/avatars/优质大块头炭烤肉.png"
    },
    {
      "name": "优质蜜汁新月薯",
      "category": "成品",
      "tier": 2,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 94,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面，可能含 35%，待 index 箭头核对；127 为涨后价，index 箭头确认",
      "icon": "data/avatars/优质蜜汁新月薯.png"
    },
    {
      "name": "普通浓郁茄汁烩面",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 612,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "原价",
      "icon": "data/avatars/普通浓郁茄汁烩面.png"
    },
    {
      "name": "普通金麦面包",
      "category": "成品",
      "tier": 1,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 135,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "原价",
      "icon": "data/avatars/普通金麦面包.png"
    },
    {
      "name": "云棉",
      "category": "原材料",
      "tier": 0,
      "group": "制造作物",
      "station": "",
      "kind": "",
      "price": 8,
      "basis": "原价",
      "confidence": "高",
      "source": "user",
      "alias": [
        "棉花"
      ],
      "note": "用户提供原价",
      "icon": "data/avatars/云棉.png"
    },
    {
      "name": "皮制加多利摆件",
      "category": "成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 72,
      "basis": "原价",
      "confidence": "中",
      "source": "rec_screen",
      "alias": [],
      "note": "售价取自制作界面",
      "icon": "data/avatars/皮制加多利摆件.png"
    },
    {
      "name": "硬木板",
      "category": "半成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 11,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "工作室商品页；无涨价箭头，售价即原价",
      "icon": "data/avatars/硬木板.png"
    },
    {
      "name": "木关节岩蹄玩具",
      "category": "成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 275,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "工作室商品页；无涨价箭头",
      "icon": "data/avatars/木关节岩蹄玩具.png"
    },
    {
      "name": "拼色皮革风景画",
      "category": "成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 165,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "页面标价 223 带涨价箭头，原价=floor(223/1.35)=165",
      "icon": "data/avatars/拼色皮革风景画.png"
    },
    {
      "name": "古力炉",
      "category": "成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 275,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "工作室商品页；无涨价箭头；材料待确认",
      "icon": "data/avatars/古力炉.png"
    },
    {
      "name": "公正之仪摆件",
      "category": "成品",
      "tier": 0,
      "group": "工艺品",
      "station": "手工",
      "kind": "",
      "price": 400,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "工作室商品页；无涨价箭头",
      "icon": "data/avatars/公正之仪摆件.png"
    },
    {
      "name": "硬木",
      "category": "原材料",
      "tier": 0,
      "group": "木材",
      "station": "",
      "kind": "",
      "price": 3,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [
        "硬木块"
      ],
      "note": "用户口述：3 Coin",
      "icon": "data/avatars/硬木.png"
    },
    {
      "name": "优质奶香薯泥",
      "category": "成品",
      "tier": 2,
      "group": "料理",
      "station": "烹饪",
      "kind": "",
      "price": 455,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "商店卡片标价 615 带35%徽标，原价 floor(615/1.35)=455；与星级样本 455 吻合",
      "icon": "data/avatars/普通奶香薯泥.png"
    },
    {
      "name": "优质金沙南瓜",
      "category": "原材料",
      "tier": 2,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 38,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "商店卡片（无徽标）",
      "icon": "data/avatars/优质金沙南瓜.png"
    },
    {
      "name": "卓越狼椒",
      "category": "原材料",
      "tier": 3,
      "group": "作物",
      "station": "",
      "kind": "",
      "price": 18,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "商店卡片（无徽标）",
      "icon": "data/avatars/优质狼椒.png"
    },
    {
      "name": "月麻",
      "category": "原材料",
      "tier": 0,
      "group": "制造作物",
      "station": "",
      "kind": "",
      "price": 6,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [
        "麻"
      ],
      "note": "商店卡片（无徽标）",
      "icon": "data/avatars/月麻.png"
    },
    {
      "name": "恒定核心",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 10,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [
        "核心"
      ],
      "note": "商店卡片（无徽标）",
      "icon": "data/avatars/恒定核心.png"
    },
    {
      "name": "磨损部件",
      "category": "原材料",
      "tier": 0,
      "group": "奇波素材",
      "station": "",
      "kind": "",
      "price": 3,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [
        "零件",
        "部件"
      ],
      "note": "商店卡片（无徽标）",
      "icon": "data/avatars/磨损部件.png"
    },
    {
      "name": "空铁矿",
      "category": "原材料",
      "tier": 0,
      "group": "矿物",
      "station": "",
      "kind": "",
      "price": 5,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [
        "空铁"
      ],
      "note": "商店卡片（无徽标）",
      "icon": "data/avatars/空铁矿.png"
    },
    {
      "name": "苍火黄矿",
      "category": "原材料",
      "tier": 0,
      "group": "矿物",
      "station": "",
      "kind": "",
      "price": 3,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [
        "苍火矿"
      ],
      "note": "商店卡片（无徽标）",
      "icon": "data/avatars/苍火黄矿.png"
    },
    {
      "name": "闪硝矿",
      "category": "原材料",
      "tier": 0,
      "group": "矿物",
      "station": "",
      "kind": "",
      "price": 10,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [
        "硝石"
      ],
      "note": "商店卡片（无徽标）",
      "icon": "data/avatars/闪硝矿.png"
    },
    {
      "name": "优质派派粉",
      "category": "半成品",
      "tier": 2,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 63,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/优质派派粉.png"
    },
    {
      "name": "优质狼椒粉",
      "category": "半成品",
      "tier": 2,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 63,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/优质狼椒粉.png"
    },
    {
      "name": "优质玉米粉",
      "category": "半成品",
      "tier": 2,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 23,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/优质玉米粉.png"
    },
    {
      "name": "优质红茄酱",
      "category": "半成品",
      "tier": 2,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 86,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/优质红茄酱.png"
    },
    {
      "name": "优质金麦面粉",
      "category": "半成品",
      "tier": 2,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 14,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/优质金麦面粉.png"
    },
    {
      "name": "卓越新月薯泥",
      "category": "半成品",
      "tier": 3,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 54,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价含新月薯涨价，已折回原价",
      "icon": "data/avatars/优质新月薯泥.png"
    },
    {
      "name": "卓越派派粉",
      "category": "半成品",
      "tier": 3,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 81,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/卓越派派粉.png"
    },
    {
      "name": "卓越狼椒粉",
      "category": "半成品",
      "tier": 3,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 81,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/卓越狼椒粉.png"
    },
    {
      "name": "卓越玉米粉",
      "category": "半成品",
      "tier": 3,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 27,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/卓越玉米粉.png"
    },
    {
      "name": "卓越红茄酱",
      "category": "半成品",
      "tier": 3,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 108,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/卓越红茄酱.png"
    },
    {
      "name": "卓越金麦面粉",
      "category": "半成品",
      "tier": 3,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 18,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/卓越金麦面粉.png"
    },
    {
      "name": "完美新月薯泥",
      "category": "半成品",
      "tier": 4,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 72,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价含新月薯涨价，已折回原价",
      "icon": "data/avatars/完美新月薯泥.png"
    },
    {
      "name": "完美派派粉",
      "category": "半成品",
      "tier": 4,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 108,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/完美派派粉.png"
    },
    {
      "name": "完美狼椒粉",
      "category": "半成品",
      "tier": 4,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 108,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/完美狼椒粉.png"
    },
    {
      "name": "完美玉米粉",
      "category": "半成品",
      "tier": 4,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 36,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/完美玉米粉.png"
    },
    {
      "name": "完美红茄酱",
      "category": "半成品",
      "tier": 4,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 144,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/完美红茄酱.png"
    },
    {
      "name": "完美金麦面粉",
      "category": "半成品",
      "tier": 4,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 23,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/完美金麦面粉.png"
    },
    {
      "name": "臻品新月薯泥",
      "category": "半成品",
      "tier": 5,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 90,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价含新月薯涨价，已折回原价",
      "icon": "data/avatars/臻品新月薯泥.png"
    },
    {
      "name": "臻品派派粉",
      "category": "半成品",
      "tier": 5,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 135,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/臻品派派粉.png"
    },
    {
      "name": "臻品狼椒粉",
      "category": "半成品",
      "tier": 5,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 135,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/臻品狼椒粉.png"
    },
    {
      "name": "臻品玉米粉",
      "category": "半成品",
      "tier": 5,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 45,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/臻品玉米粉.png"
    },
    {
      "name": "臻品红茄酱",
      "category": "半成品",
      "tier": 5,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 180,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/臻品红茄酱.png"
    },
    {
      "name": "臻品金麦面粉",
      "category": "半成品",
      "tier": 5,
      "group": "料理半成品",
      "station": "磨坊",
      "kind": "料理半成品",
      "price": 27,
      "basis": "原价",
      "confidence": "高",
      "source": "live",
      "alias": [],
      "note": "磨坊星级变体；店内价即原价",
      "icon": "data/avatars/臻品金麦面粉.png"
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
      "ingredient": "普通新月薯",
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
      "ingredient": "普通新月薯",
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
      "ingredient": "元素凝质",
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
      "ingredient": "普通红茄酱",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通丰获恩典",
      "ingredient": "普通糖心包菜",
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
      "ingredient": "普通金麦面粉",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通南瓜杰克蛋糕",
      "ingredient": "普通金麦面粉",
      "qty": 72,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通南瓜杰克蛋糕",
      "ingredient": "普通玉米粉",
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
      "ingredient": "普通金沙南瓜",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通卷卷蛋饼",
      "ingredient": "普通金麦面粉",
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
      "ingredient": "普通金麦",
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
      "ingredient": "普通金沙南瓜",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通双色派派糖",
      "ingredient": "普通水灵瓜",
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
      "ingredient": "普通派派",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通圆滚滚南瓜包",
      "ingredient": "普通金沙南瓜",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通圆滚滚南瓜包",
      "ingredient": "普通玉米粉",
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
      "ingredient": "普通狼椒粉",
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
      "ingredient": "普通新月薯泥",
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
      "ingredient": "普通金麦",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通幸运甜糕",
      "ingredient": "普通玉米粉",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通幸运甜糕",
      "ingredient": "普通糖心包菜",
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
      "ingredient": "普通丰盈玉米",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通新月炖肉",
      "ingredient": "普通新月薯泥",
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
      "ingredient": "普通新月薯",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通星临者素肉丸",
      "ingredient": "普通新月薯",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通星临者素肉丸",
      "ingredient": "普通红茄",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通星临者素肉丸",
      "ingredient": "普通狼椒",
      "qty": 1,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通汁汁炖肉",
      "ingredient": "普通狼椒粉",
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
      "ingredient": "普通派派",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通派派酥",
      "ingredient": "普通派派",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通派派酥",
      "ingredient": "普通金麦面粉",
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
      "ingredient": "普通红茄酱",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通浓郁茄汁烩面",
      "ingredient": "普通金麦面粉",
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
      "ingredient": "普通水灵瓜",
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
      "ingredient": "普通糖心包菜",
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
      "ingredient": "普通狼椒",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通火辣辣辣红果",
      "ingredient": "普通狼椒粉",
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
      "ingredient": "普通狼椒",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通狼牙月薯",
      "ingredient": "普通狼椒粉",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通狼牙月薯",
      "ingredient": "普通新月薯",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通玉米煎饼",
      "ingredient": "普通金麦",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通玉米煎饼",
      "ingredient": "普通丰盈玉米",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通玉米粉",
      "ingredient": "普通丰盈玉米",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通珍珠薯泥",
      "ingredient": "普通玉米粉",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通珍珠薯泥",
      "ingredient": "普通新月薯泥",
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
      "ingredient": "普通脆心红萝",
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
      "ingredient": "普通脆心红萝",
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
      "ingredient": "普通丰盈玉米",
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
      "ingredient": "普通金沙南瓜",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通秋日田园派",
      "ingredient": "普通金麦面粉",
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
      "ingredient": "普通红茄酱",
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
      "ingredient": "普通红茄酱",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通红茄汁",
      "ingredient": "普通狼椒粉",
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
      "ingredient": "普通红茄",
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
      "ingredient": "普通红茄",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通红萝排骨汤",
      "ingredient": "普通脆心红萝",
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
      "ingredient": "普通红茄酱",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通茄红肉丸",
      "ingredient": "普通糖心包菜",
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
      "ingredient": "普通金麦面粉",
      "qty": 72,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通蛋烧满味",
      "ingredient": "普通红茄",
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
      "ingredient": "普通金麦",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通谷仓满溢",
      "ingredient": "普通丰盈玉米",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通谷仓满溢",
      "ingredient": "普通金沙南瓜",
      "qty": 2,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通谷仓满溢",
      "ingredient": "普通新月薯",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通跑得快",
      "ingredient": "普通狼椒粉",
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
      "ingredient": "普通金麦面粉",
      "qty": 6,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通金麦面粉",
      "ingredient": "普通金麦",
      "qty": 3,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通隔夜金麦",
      "ingredient": "普通金麦",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通隔夜金麦",
      "ingredient": "普通派派粉",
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
      "ingredient": "普通糖心包菜",
      "qty": 4,
      "confidence": "高",
      "note": "截图模板匹配"
    },
    {
      "product": "普通风拂麦田",
      "ingredient": "普通玉米粉",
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
      "ingredient": "月麻",
      "qty": 3,
      "confidence": "高",
      "note": "live 2026-11-29 磨坊；用户确认：月麻布的原料是月麻"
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
      "product": "精鞣皮革",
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
    },
    {
      "product": "硬木板",
      "ingredient": "硬木",
      "qty": 3,
      "confidence": "高",
      "note": "live 2026-11-29 工作室商品页（硬木板=硬木加工）"
    },
    {
      "product": "木关节岩蹄玩具",
      "ingredient": "硬木板",
      "qty": 5,
      "confidence": "高",
      "note": "live 2026-11-29 工作室商品页"
    },
    {
      "product": "拼色皮革风景画",
      "ingredient": "精鞣皮革",
      "qty": 3,
      "confidence": "高",
      "note": "live 2026-11-29 工作室商品页"
    },
    {
      "product": "公正之仪摆件",
      "ingredient": "镜铁锭",
      "qty": 5,
      "confidence": "高",
      "note": "live 2026-11-29 工作室商品页（材料悬停提示确认是镜铁锭）"
    },
    {
      "product": "古力炉",
      "ingredient": "坚岩砖",
      "qty": 5,
      "confidence": "高",
      "note": "live 2026-11-29 工作室商品页（用户确认：蓝色品质的坚岩砖）"
    }
  ]
};
});
