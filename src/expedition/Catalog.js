export default {
 "names": {
  "driftwood": "漂木",
  "plant_fiber": "植物纤维",
  "carpentry_flint": "燧石碎砾",
  "carpentry_wood": "木枝木材",
  "wet_clay": "湿黏土",
  "empty_shell": "空贝壳",
  "workshop_resin": "树脂油",
  "raw_water": "原水",
  "old_cloth": "织物",
  "workshop_iron": "旧铁件",
  "fire_sand": "耐火砂",
  "berries": "浆果",
  "fish_raw": "生鱼肉",
  "salt": "盐",
  "pigment": "松烟颜料",
  "glass": "回收玻璃",
  "cut_stone": "凿石",
  "copper": "铜片",
  "seawater": "海水",
  "rope": "简绳",
  "clay_bowl": "陶钵",
  "boiled_water": "煮净水",
  "fish_cooked": "烤鱼",
  "plant_bait": "植物饵",
  "bench_board": "小木板",
  "bench_beam": "横梁",
  "reinforced_rope": "加固绳",
  "fixing_pin": "固定销",
  "island_capture_tool": "岛式捕获工具",
  "tinder": "火绒",
  "stone_hammer": "石锤",
  "torch": "火把",
  "shovel": "小铲子",
  "roast_plant": "烤浆果",
  "waterskin": "水袋",
  "warm_cloth": "暖布卷",
  "fish_bait": "鱼肉饵",
  "rain_board": "防雨板",
  "mortar": "灰泥",
  "filter_core": "滤芯",
  "food_kit": "储粮套",
  "care_kit": "养护包",
  "track_note": "追踪图记",
  "rope_kit": "下崖用的绳具",
  "water_soup": "补水汤",
  "flippers": "弹性脚蹼",
  "air_kit": "气具维护包",
  "dive_bag": "水下采拾袋",
  "spear": "石矛",
  "axe": "石斧",
  "steel_spear": "铁矛",
  "crowbar": "撬棍",
  "lens_glass": "备用镜片",
  "copper_block": "铜块",
  "lens_mount": "主灯镜座",
  "rod_item": "鱼竿",
  "buoy_kit": "浮标套件",
  "tide_note": "潮汐图记",
  "trip_food": "远征食包",
  "lantern": "防潮灯",
  "boat_kit": "轻舟修件",
  "chart_pack": "海图标记包"
 },
 "recipes": [
  {
   "id": "W01",
   "out": "spear",
   "n": 1,
   "cost": {
    "driftwood": 2,
    "carpentry_flint": 1,
    "rope": 1
   },
   "at": "hand",
   "tier": 0
  },
  {
   "id": "W02",
   "out": "axe",
   "n": 1,
   "cost": {
    "carpentry_flint": 2,
    "carpentry_wood": 2,
    "rope": 1
   },
   "at": "hand",
   "tier": 0
  },
  {
   "id": "R01",
   "out": "tinder",
   "n": 2,
   "cost": {
    "plant_fiber": 2
   },
   "at": "hand",
   "tier": 0
  },
  {
   "id": "R02",
   "out": "rope",
   "n": 1,
   "cost": {
    "plant_fiber": 3
   },
   "at": "hand",
   "tier": 0,
   "legacy": "rope"
  },
  {
   "id": "R03",
   "out": "stone_hammer",
   "n": 1,
   "cost": {
    "carpentry_flint": 2,
    "carpentry_wood": 1,
    "rope": 1
   },
   "at": "hand",
   "tier": 0
  },
  {
   "id": "R04",
   "out": "torch",
   "n": 1,
   "cost": {
    "driftwood": 1,
    "tinder": 1,
    "workshop_resin": 1
   },
   "at": "hand",
   "tier": 0
  },
  {
   "id": "R05",
   "out": "shovel",
   "n": 1,
   "cost": {
    "carpentry_flint": 2,
    "carpentry_wood": 1
   },
   "at": "hand",
   "tier": 0
  },
  {
   "id": "R06",
   "out": "clay_bowl",
   "n": 1,
   "cost": {
    "wet_clay": 2,
    "fire_sand": 1
   },
   "at": "fire",
   "tier": 1,
   "legacy": "bowl"
  },
  {
   "id": "R07",
   "out": "boiled_water",
   "n": 2,
   "cost": {
    "raw_water": 2
   },
   "at": "fire",
   "tier": 1,
   "legacy": "boil"
  },
  {
   "id": "R08",
   "out": "roast_plant",
   "n": 2,
   "cost": {
    "berries": 2
   },
   "at": "fire",
   "tier": 1
  },
  {
   "id": "R09",
   "out": "fish_cooked",
   "n": 1,
   "cost": {
    "fish_raw": 1
   },
   "at": "fire",
   "tier": 1
  },
  {
   "id": "R10",
   "out": "waterskin",
   "n": 1,
   "cost": {
    "old_cloth": 2,
    "rope": 1,
    "workshop_resin": 1
   },
   "at": "hand",
   "tier": 1
  },
  {
   "id": "R11",
   "out": "warm_cloth",
   "n": 1,
   "cost": {
    "old_cloth": 2,
    "plant_fiber": 2
   },
   "at": "hand",
   "tier": 1
  },
  {
   "id": "R12",
   "out": "rod_item",
   "n": 1,
   "cost": {
    "carpentry_wood": 2,
    "rope": 2,
    "carpentry_flint": 1
   },
   "at": "hand",
   "tier": 1
  },
  {
   "id": "R13",
   "out": "plant_bait",
   "n": 4,
   "cost": {
    "berries": 1,
    "plant_fiber": 1
   },
   "at": "hand",
   "tier": 1,
   "legacy": "bait"
  },
  {
   "id": "R14",
   "out": "fish_bait",
   "n": 4,
   "cost": {
    "fish_raw": 1,
    "salt": 1
   },
   "at": "hand",
   "tier": 1
  },
  {
   "id": "R15",
   "out": "bench_board",
   "n": 3,
   "cost": {
    "carpentry_wood": 2
   },
   "at": "bench",
   "tier": 2,
   "legacy": "bench0"
  },
  {
   "id": "R16",
   "out": "bench_beam",
   "n": 1,
   "cost": {
    "carpentry_wood": 2,
    "rope": 1
   },
   "at": "bench",
   "tier": 2,
   "legacy": "bench1"
  },
  {
   "id": "R17",
   "out": "reinforced_rope",
   "n": 1,
   "cost": {
    "rope": 2,
    "workshop_resin": 1
   },
   "at": "bench",
   "tier": 2,
   "legacy": "bench2"
  },
  {
   "id": "R18",
   "out": "fixing_pin",
   "n": 2,
   "cost": {
    "workshop_iron": 1
   },
   "at": "bench",
   "tier": 2,
   "legacy": "bench3"
  },
  {
   "id": "R19",
   "out": "rain_board",
   "n": 2,
   "cost": {
    "bench_board": 2,
    "workshop_resin": 1
   },
   "at": "bench",
   "tier": 2
  },
  {
   "id": "R20",
   "out": "mortar",
   "n": 2,
   "cost": {
    "wet_clay": 1,
    "empty_shell": 1,
    "fire_sand": 1
   },
   "at": "bench",
   "tier": 2
  },
  {
   "id": "R21",
   "out": "filter_core",
   "n": 1,
   "cost": {
    "empty_shell": 1,
    "fire_sand": 1,
    "plant_fiber": 2
   },
   "at": "bench",
   "tier": 2
  },
  {
   "id": "R22",
   "out": "food_kit",
   "n": 1,
   "cost": {
    "bench_board": 1,
    "workshop_resin": 1,
    "salt": 1
   },
   "at": "bench",
   "tier": 2
  },
  {
   "id": "R23",
   "out": "old_cloth",
   "n": 2,
   "cost": {
    "plant_fiber": 4,
    "rope": 1
   },
   "at": "bench",
   "tier": 2
  },
  {
   "id": "R24",
   "out": "care_kit",
   "n": 1,
   "cost": {
    "carpentry_flint": 1,
    "workshop_resin": 1,
    "old_cloth": 1
   },
   "at": "bench",
   "tier": 2
  },
  {
   "id": "R25",
   "out": "track_note",
   "n": 1,
   "cost": {
    "old_cloth": 1,
    "pigment": 1
   },
   "at": "bench",
   "tier": 2
  },
  {
   "id": "R27",
   "out": "rope_kit",
   "n": 1,
   "cost": {
    "reinforced_rope": 2,
    "fixing_pin": 2
   },
   "at": "bench",
   "tier": 3
  },
  {
   "id": "R31",
   "out": "workshop_iron",
   "n": 2,
   "cost": {
    "bench_beam": 1,
    "fire_sand": 2,
    "mortar": 1
   },
   "at": "forge",
   "tier": 3
  },
  {
   "id": "R34",
   "out": "lens_glass",
   "n": 2,
   "cost": {
    "fire_sand": 2,
    "wet_clay": 1
   },
   "at": "forge",
   "tier": 3
  },
  {
   "id": "R35",
   "out": "copper_block",
   "n": 1,
   "cost": {
    "copper": 1,
    "workshop_iron": 1,
    "workshop_resin": 1
   },
   "at": "forge",
   "tier": 4
  },
  {
   "id": "R39",
   "out": "lens_mount",
   "n": 1,
   "cost": {
    "lens_glass": 2,
    "copper_block": 1,
    "mortar": 2
   },
   "at": "optics",
   "tier": 5
  },
  {
   "id": "R36",
   "out": "flippers",
   "n": 1,
   "cost": {
    "old_cloth": 2,
    "reinforced_rope": 1,
    "workshop_resin": 1
   },
   "at": "bench",
   "tier": 4
  },
  {
   "id": "R37",
   "out": "air_kit",
   "n": 1,
   "cost": {
    "filter_core": 1,
    "fixing_pin": 2,
    "rain_board": 1
   },
   "at": "bench",
   "tier": 4
  },
  {
   "id": "R38",
   "out": "dive_bag",
   "n": 1,
   "cost": {
    "old_cloth": 1,
    "reinforced_rope": 2,
    "fixing_pin": 1
   },
   "at": "bench",
   "tier": 4
  },
  {
   "id": "R28",
   "out": "buoy_kit",
   "n": 1,
   "cost": {
    "driftwood": 2,
    "reinforced_rope": 1,
    "rain_board": 1
   },
   "at": "bench",
   "tier": 3
  },
  {
   "id": "R29",
   "out": "tide_note",
   "n": 1,
   "cost": {
    "old_cloth": 1,
    "pigment": 1,
    "empty_shell": 1
   },
   "at": "bench",
   "tier": 3
  },
  {
   "id": "R30",
   "out": "trip_food",
   "n": 2,
   "cost": {
    "roast_plant": 2,
    "food_kit": 1,
    "salt": 1
   },
   "at": "stove",
   "tier": 3
  },
  {
   "id": "R32",
   "out": "lantern",
   "n": 1,
   "cost": {
    "fixing_pin": 1,
    "old_cloth": 1,
    "glass": 1,
    "workshop_resin": 1
   },
   "at": "bench",
   "tier": 3
  },
  {
   "id": "R33",
   "out": "boat_kit",
   "n": 1,
   "cost": {
    "rain_board": 2,
    "reinforced_rope": 1,
    "fixing_pin": 2
   },
   "at": "slip",
   "tier": 4
  },
  {
   "id": "R40",
   "out": "salt",
   "n": 2,
   "cost": {
    "seawater": 2
   },
   "at": "stove",
   "tier": 3
  },
  {
   "id": "R41",
   "out": "chart_pack",
   "n": 2,
   "cost": {
    "old_cloth": 1,
    "tinder": 1,
    "pigment": 1
   },
   "at": "bench",
   "tier": 3
  },
  {
   "id": "R42",
   "out": "water_soup",
   "n": 2,
   "cost": {
    "boiled_water": 1,
    "berries": 2
   },
   "at": "fire",
   "tier": 1
  },
  {
   "id": "R26",
   "out": "island_capture_tool",
   "n": 1,
   "cost": {
    "reinforced_rope": 1,
    "carpentry_flint": 1,
    "fixing_pin": 1
   },
   "at": "bench",
   "tier": 2,
   "legacy": "bench4"
  }
 ],
 "pieces": [
  {
   "id": "B01",
   "name": "应急卧具",
   "cost": {
    "plant_fiber": 3,
    "rope": 1
   },
   "tier": 0,
   "size": [
    1.0,
    0.22,
    2.0
   ],
   "rest": [
    "ground",
    "deck"
   ]
  },
  {
   "id": "B03",
   "name": "粗木平台",
   "cost": {
    "driftwood": 4,
    "rope": 2
   },
   "tier": 1,
   "size": [
    2.0,
    0.24,
    2.0
   ],
   "rest": [
    "ground",
    "deck"
   ],
   "deck": true
  },
  {
   "id": "B05",
   "name": "简易储箱",
   "cost": {
    "driftwood": 4,
    "rope": 2
   },
   "tier": 1,
   "size": [
    1.0,
    0.7,
    0.65
   ],
   "rest": [
    "ground",
    "deck"
   ],
   "store": true
  },
  {
   "id": "B06",
   "name": "帆布遮阳",
   "cost": {
    "old_cloth": 2,
    "rope": 2,
    "carpentry_wood": 2
   },
   "tier": 1,
   "size": [
    2.0,
    2.2,
    2.0
   ],
   "rest": [
    "ground",
    "deck"
   ]
  },
  {
   "id": "B07",
   "name": "营地路牌",
   "cost": {
    "carpentry_wood": 2,
    "carpentry_flint": 1
   },
   "tier": 1,
   "size": [
    0.7,
    1.4,
    0.2
   ],
   "rest": [
    "ground",
    "deck"
   ]
  },
  {
   "id": "B08",
   "name": "晾架",
   "cost": {
    "carpentry_wood": 3,
    "plant_fiber": 3
   },
   "tier": 1,
   "size": [
    1.6,
    1.5,
    0.5
   ],
   "rest": [
    "ground",
    "deck"
   ]
  },
  {
   "id": "B10",
   "name": "木桩",
   "cost": {
    "bench_beam": 1,
    "carpentry_flint": 1
   },
   "tier": 2,
   "size": [
    0.3,
    1.2,
    0.3
   ],
   "rest": [
    "ground",
    "deck"
   ]
  },
  {
   "id": "B11",
   "name": "柱梁组",
   "cost": {
    "bench_beam": 2,
    "fixing_pin": 2
   },
   "tier": 2,
   "size": [
    2.0,
    2.4,
    0.24
   ],
   "rest": [
    "ground",
    "deck"
   ],
   "wall": true
  },
  {
   "id": "B12",
   "name": "方地板",
   "cost": {
    "bench_board": 3,
    "fixing_pin": 1
   },
   "tier": 2,
   "size": [
    2.0,
    0.16,
    2.0
   ],
   "rest": [
    "ground",
    "deck"
   ],
   "deck": true
  },
  {
   "id": "B13",
   "name": "三角地板",
   "cost": {
    "bench_board": 2,
    "fixing_pin": 1
   },
   "tier": 2,
   "size": [
    2.0,
    0.16,
    2.0
   ],
   "rest": [
    "ground",
    "deck"
   ],
   "deck": true
  },
  {
   "id": "B14",
   "name": "实体墙",
   "cost": {
    "bench_board": 3,
    "fixing_pin": 1
   },
   "tier": 2,
   "size": [
    2.0,
    2.4,
    0.18
   ],
   "rest": [
    "ground",
    "deck"
   ],
   "wall": true
  },
  {
   "id": "B15",
   "name": "开窗墙",
   "cost": {
    "bench_board": 2,
    "fixing_pin": 1
   },
   "tier": 2,
   "size": [
    2.0,
    2.4,
    0.18
   ],
   "rest": [
    "ground",
    "deck"
   ],
   "wall": true
  },
  {
   "id": "B16",
   "name": "门墙组",
   "cost": {
    "bench_board": 3,
    "fixing_pin": 2
   },
   "tier": 2,
   "size": [
    2.0,
    2.4,
    0.18
   ],
   "rest": [
    "ground",
    "deck"
   ],
   "wall": true
  },
  {
   "id": "B17",
   "name": "斜屋顶",
   "cost": {
    "rain_board": 3,
    "bench_beam": 1
   },
   "tier": 2,
   "size": [
    2.2,
    0.7,
    2.2
   ],
   "rest": [
    "wall"
   ]
  },
  {
   "id": "B18",
   "name": "楼梯",
   "cost": {
    "bench_board": 4,
    "bench_beam": 1
   },
   "tier": 2,
   "size": [
    1.2,
    1.2,
    2.0
   ],
   "rest": [
    "ground",
    "deck"
   ]
  },
  {
   "id": "B19",
   "name": "临边扶栏",
   "cost": {
    "bench_board": 2,
    "fixing_pin": 1
   },
   "tier": 2,
   "size": [
    2.0,
    1.0,
    0.12
   ],
   "rest": [
    "ground",
    "deck"
   ]
  },
  {
   "id": "B20",
   "name": "煮灶",
   "cost": {
    "cut_stone": 3,
    "mortar": 2,
    "carpentry_flint": 2
   },
   "tier": 3,
   "size": [
    1.5,
    1.0,
    1.0
   ],
   "rest": [
    "ground",
    "deck"
   ]
  },
  {
   "id": "B22",
   "name": "过滤架",
   "cost": {
    "carpentry_wood": 3,
    "filter_core": 1,
    "rope": 2
   },
   "tier": 3,
   "size": [
    1.2,
    1.6,
    0.8
   ],
   "rest": [
    "ground",
    "deck"
   ],
   "near_water": true
  },
  {
   "id": "B23",
   "name": "蓄雨池",
   "cost": {
    "cut_stone": 4,
    "mortar": 3,
    "rain_board": 1
   },
   "tier": 3,
   "size": [
    1.8,
    0.7,
    1.8
   ],
   "rest": [
    "ground",
    "deck"
   ]
  },
  {
   "id": "B27",
   "name": "缓坡接岸",
   "cost": {
    "bench_board": 4,
    "reinforced_rope": 1
   },
   "tier": 3,
   "size": [
    2.0,
    0.5,
    3.0
   ],
   "rest": [
    "ground"
   ],
   "where": "edge"
  },
  {
   "id": "B28",
   "name": "短码头",
   "cost": {
    "bench_beam": 3,
    "bench_board": 5,
    "fixing_pin": 2
   },
   "tier": 3,
   "size": [
    2.0,
    0.4,
    6.0
   ],
   "rest": [
    "ground"
   ],
   "where": "edge"
  },
  {
   "id": "B29",
   "name": "海梯",
   "cost": {
    "bench_beam": 2,
    "reinforced_rope": 2
   },
   "tier": 3,
   "size": [
    0.9,
    1.6,
    0.4
   ],
   "rest": [
    "ground"
   ],
   "where": "edge"
  },
  {
   "id": "B30",
   "name": "浮标",
   "cost": {
    "buoy_kit": 1
   },
   "tier": 3,
   "size": [
    0.8,
    1.6,
    0.8
   ],
   "rest": [
    "ground"
   ],
   "where": "water"
  },
  {
   "id": "B32",
   "name": "泊船缆位",
   "cost": {
    "reinforced_rope": 2,
    "fixing_pin": 2,
    "bench_beam": 1
   },
   "tier": 4,
   "size": [
    0.7,
    1.2,
    0.7
   ],
   "rest": [
    "ground"
   ],
   "where": "edge"
  },
  {
   "id": "B33",
   "name": "露天灯台",
   "cost": {
    "lantern": 1,
    "bench_board": 2,
    "fixing_pin": 1
   },
   "tier": 3,
   "size": [
    0.7,
    2.4,
    0.7
   ],
   "rest": [
    "ground",
    "deck"
   ]
  },
  {
   "id": "B38",
   "name": "潮汐路线旗",
   "cost": {
    "chart_pack": 1,
    "carpentry_wood": 1
   },
   "tier": 3,
   "size": [
    0.6,
    2.2,
    0.3
   ],
   "rest": [
    "ground",
    "deck"
   ]
  },
  {
   "id": "B39",
   "name": "浮动安全靠台",
   "cost": {
    "buoy_kit": 2,
    "rain_board": 3,
    "reinforced_rope": 2
   },
   "tier": 4,
   "size": [
    2.4,
    0.4,
    2.4
   ],
   "rest": [
    "ground"
   ],
   "where": "water"
  },
  {
   "id": "B36",
   "name": "壁挂绳篮",
   "cost": {
    "reinforced_rope": 1,
    "old_cloth": 1
   },
   "tier": 2,
   "size": [
    0.6,
    0.5,
    0.4
   ],
   "rest": [
    "ground",
    "deck"
   ],
   "store": true
  },
  {
   "id": "B37",
   "name": "矮凳阅读位",
   "cost": {
    "bench_board": 2,
    "carpentry_wood": 2
   },
   "tier": 2,
   "size": [
    0.8,
    0.5,
    0.5
   ],
   "rest": [
    "ground",
    "deck"
   ]
  }
 ],
 "discoveries": [
  {
   "id": "F01",
   "name": "倒下的航标",
   "at": [
    -2.2,
    19.2
   ],
   "text": "航标倒了，底下刻着怎么搭棚。",
   "gift": {},
   "clue": "port"
  },
  {
   "id": "F02",
   "name": "退潮后的贝壳",
   "at": [
    -9.6,
    20.6
   ],
   "text": "退潮露出的石阶边积着空贝壳。",
   "gift": {
    "empty_shell": 2
   }
  },
  {
   "id": "F03",
   "name": "倒柏树上的尺子",
   "at": [
    -4.4,
    -6.4
   ],
   "text": "倒柏的枝杈指向坡上。树干上钉着一把磨损的木工标尺。",
   "gift": {},
   "clue": "wood"
  },
  {
   "id": "F04",
   "name": "磨损的石槽",
   "at": [
    -2.9,
    -33.4
   ],
   "text": "石槽缺口里凝着一团树脂。",
   "gift": {
    "workshop_resin": 1
   }
  },
  {
   "id": "F05",
   "name": "两道瀑布下的石台",
   "at": [
    53.0,
    -35.4
   ],
   "text": "两道瀑布在这里汇到一起。石头上画着怎么把水引进池子，再把泥沙滤掉。",
   "gift": {
    "raw_water": 4
   },
   "clue": "parts"
  },
  {
   "id": "F06",
   "name": "坡上的亭子",
   "at": [
    -12.0,
    -102.6
   ],
   "text": "亭子能挡风，可以在这里歇脚。亭里还有一盏能点亮的灯。",
   "gift": {},
   "clue": "rest"
  },
  {
   "id": "F07",
   "name": "芦苇边的脚印",
   "at": [
    46.0,
    1.8
   ],
   "text": "退潮后泥上有一串水鸟脚印。旁边可以割些芦苇。",
   "gift": {
    "plant_fiber": 4
   }
  },
  {
   "id": "F08",
   "name": "盐田木桩上的铜牌",
   "at": [
    66.0,
    3.0
   ],
   "text": "铜牌上写着修东西要带加固绳和固定销。旁边的石座可以挂绳。",
   "gift": {
    "salt": 3
   },
   "clue": "parts"
  },
  {
   "id": "F09",
   "name": "试烧砖头的地方",
   "at": [
    2.0,
    -98.5
   ],
   "text": "砖缺了一角，里面露出了一层耐火砂。",
   "gift": {
    "fire_sand": 3
   }
  },
  {
   "id": "F10",
   "name": "沙滩上的小水池",
   "at": [
    -23.0,
    20.2
   ],
   "text": "潮池里留着新鲜海藻，岩缝里有蟹壳。",
   "gift": {
    "seaweed": 1
   }
  },
  {
   "id": "F12",
   "name": "主灯的零件图",
   "at": [
    -16.4,
    -109.4
   ],
   "text": "照牌子上的图做主灯镜座。铜触块不够的话，用两片备用铜片接在一起。",
   "gift": {},
   "clue": "plate"
  },
  {
   "id": "C-falls",
   "name": "瀑布边的水房",
   "at": [
    65.2,
    -39.4
   ],
   "text": "石架上画着怎么滤水，旁边还有一块能用的滤芯。",
   "gift": {
    "filter_core": 1
   }
  },
  {
   "id": "C-kiln",
   "name": "旧砖窑的夹层",
   "at": [
    18.7,
    -101.0
   ],
   "text": "夹层里还有几块耐火砖、一点颜料和几件旧铁零件。",
   "gift": {
    "fire_sand": 3,
    "pigment": 2,
    "workshop_iron": 1
   }
  },
  {
   "id": "F13",
   "name": "红树根下的旧船锚",
   "at": [
    11.2,
    14.6
   ],
   "text": "一枚小船锚卡在红树根系之间，锚杆上刻着一道盐花的记号，和阿棠盐袋上的印一样。",
   "gift": {
    "copper": 1
   },
   "clue": "mangrove"
  },
  {
   "id": "F14",
   "name": "长风顶上的风向标",
   "at": [
    18.1,
    9.4
   ],
   "text": "山顶的风向标卡住了，指针还朝着西岭的哨所。",
   "gift": {
    "old_cloth": 1
   },
   "clue": "west"
  },
  {
   "id": "F15",
   "name": "雾岭泉谷的陶片",
   "at": [
    6.3,
    12.9
   ],
   "text": "坡上埋了几块陶片，拼起来是个滤水碗。碗上的孔跟旧水管上的记号对得上。",
   "gift": {
    "wet_clay": 2
   },
   "clue": "east"
  },
  {
   "id": "F16",
   "name": "沉桅旁的防水筒",
   "at": [
    4.2,
    7.7
   ],
   "text": "断桅下面有个防水筒，里面有张没泡湿的值班记录。盖子上刻着梅拉的名字。",
   "gift": {
    "glass": 1
   },
   "clue": "reef"
  },
  {
   "id": "F17",
   "name": "黑岬前哨的家书",
   "at": [
    9.8,
    11.3
   ],
   "text": "前哨石缝里塞着一封没寄出的家书，信封上的地址是白墙港长栈桥。收信人姓周。",
   "gift": {
    "pigment": 1
   },
   "clue": "cape"
  },
  {
   "id": "F18",
   "name": "沉船湾的铜锁",
   "at": [
    7.6,
    13.2
   ],
   "text": "湾边沙里埋着一把砸开的铜锁，锁芯里还卡着半截钥匙。船舱里的宝箱早就被人先一步打开过。",
   "gift": {
    "copper": 1
   },
   "clue": "pine"
  }
 ],
 "notes": {
  "parts": "《维修备件单》——提欧手记：绳降套件用加固绳两束、固定销两枚，挂在北崖那对旧石座上。走东侧石径一样能上去，别为省脚力冒险。",
  "theo": "维修站记录——提欧：是我把信标连杆改成了人工延时。那一夜主礁方向的旧航线必须断开，副灯得靠人手一盏盏点亮。若你看到这页，请让港口和山脊两盏灯彼此望见。原因记在更深的地方，守灯人梅拉知道。",
  "ridge_lamp": "山脊副灯重新亮起。从这里能望见旧港的灯。",
  "chapter1": "第一章《港口回声》完成：旧港第一盏灯亮了，这里成了你的落脚点。提欧的维修站在北崖上。",
  "chapter2": "第二章《断路》完成：港口与山脊两盏副灯互相望见。旧航线是被人主动断开的——答案还在水下。",
  "chapter3": "第三章《空船》完成：拖船上还有人活着。阿棠指了路，钥匙和撬棍分头藏在盐仓与南礁。",
  "chapter4": "第四章《潮下信号》完成：中央灯是梅拉为引开拖船主动熄灭的，随后毁于风浪。",
  "chapter5": "第五章《触礁之夜》完成：错的是旧海图，签收的是船长，大陆对外说全员获救。撬棍到手。",
  "chapter6": "第六章《黑岬》完成：主灯齿轮匣到手。可以去修主灯了。",
  "wind": "风向石：那一夜强风自东南来。旧海图把一道礁脊误标成通航水道，风正把船推向它。",
  "backup": "技术水房备份——守灯人梅拉：我切断了中央灯。有条拖船照着旧图把礁脊当航道。岸上的分区灯还照着近岸，风一过我就把主灯接回去。",
  "archive": "守灯人档案——梅拉：拖船转向了。浪打进灯室，镜座裂了，主灯没能再亮。读到这页的人：先把海图上的礁改过来；要不要召外面的人，请你自己决定。",
  "airbox": "防浪储物箱：里面是脚蹼、补气装备和水下采拾袋的做法图。G4 开放。",
  "mech_log": "机械台档案：梅拉停灯前把识别码齿轮收进了抽屉。两套齿轮都在——一套向大陆报遇险识别码，一套按岛与岛互相应答的灯序。装哪一套，灯就替谁说话。",
  "choice": "主灯修好了。装哪一套齿轮？\n\n  1  召大陆：改回求援识别码，等大陆的船来\n  2  守群岛：接着用岛际互助灯序\n  退格  先不决定\n\n两种选择都保留营地、物品和记录，之后可以继续生活。\n选定后不能更改。",
  "rescue": "你装上了求援齿轮。入夜，主灯打出旧识别码。第三下闪光之后，海平线上有一点灯回应了。\n救援船在港外下锚，水手把补给搬上岸。你没有急着走——这里已经有你的墙、你的火和你点亮的路。\n\n结局《回信》· 旧港边的补给箱每个游戏日可领一次。回车继续",
  "stay": "你装上了互助灯序。主灯亮过一下，旧港应了一下，山脊接着应了一下，风脊小亭最后亮起。\n没有船从大陆来，可这片海上的人知道，这里有人守着灯。\n\n结局《守灯》· 灯会一直按这个次序亮着。回车继续",
  "wreck": "邮袋上的渡约：海雾里看不见岸，先举一盏长灯表明是人，再按当天的潮位回短灯。",
  "staff": "初望屿潮尺：湿线停在二格。今天的接驳信号是一长、两短。",
  "bell": "雾中有船应灯。摆渡人说，白墙港的最后一袋信还没送到。",
  "west_book": "长风哨交班簿：风会转，基准不会转。西岭风标上，朝北的一面刻着三道深槽。",
  "west_vane": "西岭风哨已归北。两岸用了同一块镜，西岸的回光却总比刻度早一拍。",
  "east_staff": "雾岭潮尺：旧漆线比现在的贝壳带高了一格。钟鼓仍在按旧潮位报时。",
  "east_drum": "雾钟已按贝壳带下调一格。东岸实测回音比正点晚两拍。",
  "aligned": "两张记录叠在一起，西早一拍，东晚两拍。三拍的间隔让两道回光终于分得开。",
  "letter": "红树屿的半张信：阿芦，瓶里装不下你的木船。我把它系在松脊西岸那棵分叉树下。——姐姐",
  "reply": "松脊西岸的回信：船我收到了。等灯再亮一次，我划给你看。封蜡里还压着一小片红树叶。",
  "rain_tank": "松脊背水人把空桶留在路口。木牌写着：高路过吊桥，看雨尺；低路进桥底，看滤床。两条路都通往峡东的分水匣。地下旧管一直通回这里。",
  "rain_gauge": "吊桥北头的雨尺缠着三道铜箍。最高一道还卡着上场山洪卷来的枝条；旁边的小字写着：开闸高度照最后一场洪水。",
  "rain_filter": "谷底两床砾石，一床结着红泥，刻有鱼纹；另一床底下还在滴水。掀开蕨叶，出水口上刻的是一枚长叶。",
  "rain_gate": "把叶纹支路开到第三格，管壁颤了三下。水从石缝下去了。沿谷底往西走，老水站的空桶终于又能盛水。",
  "captain": "船长日志：出航前公司给海图换了新封皮，里面还是三十年前的旧图，把礁脊画成了水道。我签了收，没有翻开看。撞礁以后从电台里听见他们对外说“全员获救”。大陆不会来搜。读到这页的人，别让那盏灯只照给他们看。"
 }
};
