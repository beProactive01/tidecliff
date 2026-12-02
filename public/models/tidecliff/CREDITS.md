# 云端潮崖 · 运行素材记录

本分支移除了旧原型的 Poly Haven 三套纹理和运行引用，原历史原型未修改。当前九张纹理由本项目的 tools/generate_coast_materials.py 本地确定性生成，不采样或调用第三方图像。这是临时环境 PBR，不代表最终写实素材。为当前候选录入的源文件以哈希校验。

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `assets/materials/source/coast_flagstone/albedo.png` | 322535 | `c8d6d016125562a8c0fe4113182b1c182f5279a97034a2aaf2ad9bcefaf6a79e` |
| `assets/materials/source/coast_flagstone/arm.png` | 205245 | `aad2ed930bbe28573de7cb3a00328b92436690481d7346b989b5fd1e1e8e6659` |
| `assets/materials/source/coast_flagstone/normal.png` | 576484 | `8dbb145e0328add59a89808a47e2a00a868d5247ff22eb71b532bd3b7f250750` |
| `assets/materials/source/coast_limestone/albedo.png` | 338335 | `74701dd21e02d270db1f68784842ad9df0de61700793979170cc6b2a1d3fee10` |
| `assets/materials/source/coast_limestone/arm.png` | 178370 | `6c859d4dc1f67650a9f70ee2ee643cbc7e52f93532501f708c6ae4c3c597461c` |
| `assets/materials/source/coast_limestone/normal.png` | 558200 | `9225267d98dc446827b6f6c1060f5bd31f94b03c4f5e4a4dbf33499a4f44d63e` |
| `assets/materials/source/coast_plaster/albedo.png` | 327472 | `0c6576c1b5e06c5214531f8daf89da9eb6faed83c8acba31f7cd5e57b2422aab` |
| `assets/materials/source/coast_plaster/arm.png` | 217030 | `eb5b9e0ccae49f9518798c5493871d33763c3604ce9202a40fa77a3a5226aa8b` |
| `assets/materials/source/coast_plaster/normal.png` | 570880 | `2ecbfae232bbc5fdfc10d4087b0f26906ca9b2b66afd8b6ce47150dc836a927c` |

## 西岸浅礁 · 可商用 CC0 模型

- [tevy · Small Limestone Rock](https://tevy.dev/models/limestone-rock-small)，v1 LOD0，[上游原件](https://tevy.dev/models/limestone-rock-small/v1/lod0.glb) SHA‑256 `427418e8d01ce341cc38f0d16aa5430ec9392166ded19345eb9a12bf21e6f2ae`。
- [tevy · Seagrass Patch](https://tevy.dev/models/seagrass-patch)，v1 LOD0，[上游原件](https://tevy.dev/models/seagrass-patch/v1/lod0.glb) SHA‑256 `add91057e6e620a0c46e63404337ba71ccd4ee8afd49282bdc49f9e79778f0e5`。
- 两项原件自带 tevy 的 [CC0 1.0 声明](https://creativecommons.org/publicdomain/zero/1.0/)。没有宣称是摄影测量资产。工程里只保留解压、去量化并把嵌入式 KTX2 转成 PNG 的 Godot 兼容副本；轮廓、材质、UV 均来自上述原件。

| Path | Bytes | SHA-256 |
|---|---:|---|
| `assets/models/reef/limestone-rock.glb` | 121832 | `3427797c76b6db0fdec86c8784c36cc833670867a6a74a22f86b8b3407b5825c` |
| `assets/models/reef/seagrass-patch.glb` | 670136 | `e11227002b6e6e6c0053ba380f4449ecd87a6ab9b9930ba7a480cb3d4c6b2c68` |
| `assets/models/reef/limestone-rock_limestone_boulders_lod0_color.png` | 62579 | `2c580d3d1a35fd7a662c2a8ed130ec33bbab1ca908fc73e23b320a97d6ddacc0` |
| `assets/models/reef/limestone-rock_limestone_boulders_lod0_normal.png` | 38166 | `54ad76c4c61f5d10885ccfa5a08456a480a9a1ecc056bef4e13770e32163a129` |
| `assets/models/reef/limestone-rock_limestone_boulders_lod0_orm.png` | 7042 | `42e06b2d79f5a269f5e08998a7f9e437aa4305fca61bef1843b4a3bdc8e4aa5d` |
| `assets/models/reef/seagrass-patch_seagrass_color_256.png` | 124735 | `555b95572aa160bec04179d0952a3e2d8cfaf87f75db41f39f897a076c2c06f1` |
| `assets/models/reef/seagrass-patch_seagrass_normal.png` | 108701 | `29e51a3b4e744661a661dc9d61a8d43950f0e90dc25d467ab6679602a5d92b7d` |

五份 PNG 是 Godot 从上述兼容 GLB 提取的贴图，许可和上游相同。

## 西岸浅礁 · 第二批模型（实扫与骨骼）

- [Yughues · Free Photogrammetric Rock - Cluster](https://opengameart.org/content/free-photogrammetric-rock-cluster)，CC0。源档案 SHA‑256 `10d97fbf68e004f827d7d7de9853722db21fda93ddba4fcb6f2bf5cb8fee560e`。使用原作者 LOD3（约 8k 三角面）、原色和法线贴图，在 Blender 中归一到已摆放的单位尺寸及地面枢轴，导出 GLB，未使用 Poly Haven。
- [tevy · Reef Fish](https://tevy.dev/models/reef-fish)，CC0 v1 LOD0，上游 SHA‑256 `30b4e22a7942180731a74308127bbade8893957c372c58da7605dd0faa47d4e7`。用同一 GLB 兼容流程保留骨架和三个动画；游戏当前启用 `swim`。
- 下表 PNG 均由 Godot 从同列 GLB 中提取，继承原素材许可。两件没有另存未解压原件入游戏。

| Path | Bytes | SHA-256 |
|---|---:|---|
| `assets/models/reef/cluster-scan.glb` | 9433444 | `2f397f13d63e2381939c313dd6738f9cdabc3d0e095c53be3432bd751895d7b0` |
| `assets/models/reef/cluster-scan_ClusterRock_diffuse.png` | 1505719 | `59880ac83c7d083735cbb72607001782411778f131e6b73dfac4a9f65330672e` |
| `assets/models/reef/cluster-scan_ClusterRock_normal.png` | 7648374 | `2c2a051f0445e2aedf765b6947d3bc2b761dfce11e0aad7958aa644ed886ce65` |
| `assets/models/reef/reef-fish.glb` | 931328 | `33c62a00101cf90de6f03e745ba4d26a65455fb0cecf130fa636f489afaea98f` |
| `assets/models/reef/reef-fish_reef-fish0_color.png` | 533937 | `625bfeca3c91b9d7fcd171602d6a7571e5ebe02948cdbc1e0c26a095a7a0a662` |
| `assets/models/reef/reef-fish_reef-fish_normal0.png` | 227670 | `8697ceee84f86ac90601729738794345503e81cc9aceef40ac2acf14dbb93c48` |
| `assets/models/reef/reef-fish_reef-fish_rough0.png` | 11511 | `19db6dc5a439f2c5b897167ab24f2265b503bf85acab10dc9486ab798cee6e36` |

## 西岸浅礁 · 珊瑚与实扫潮沙

- [tevy · Brain Coral](https://tevy.dev/models/brain-coral)、[Staghorn Coral](https://tevy.dev/models/staghorn-coral)，CC0 v1 LOD0。上游 SHA‑256 分别为 `1753f65ed23ae952ff40e345ca4ca32133cb4a6056c482f8f1e7f6c43ef47098`、`4274f173474c40fde88e585d2f5b3d82de7aef6fca9ccd062f7f50667fb990ac`。保持原形状、材质与 UV，转换可兼容 GLB；同名 PNG 为 Godot 提取。
- [ambientCG · Ground 061](https://ambientcg.com/view?id=Ground061)，CC0，实测表面摄影测量材质。1K-JPG 原压缩包 SHA‑256 `12cfdf98ec086fc6ed1242d9f3cedd7c4f82cd44721ed06cba13ece97ab1915c`。游戏保留原色、OpenGL 法线和粗糙度，不使用未列入的包内文件。

| Path | Bytes | SHA-256 |
|---|---:|---|
| `assets/materials/source/reef_sand/Color.jpg` | 431327 | `e3023cfb25ca80dfc0c47cb0b49dcaf4b9fdb30ebd3b3c814a082c21fcfa588a` |
| `assets/materials/source/reef_sand/NormalGL.jpg` | 675678 | `a039e1179e761eec31651a69490626597725a9321289beaa3db9078f50cca11b` |
| `assets/materials/source/reef_sand/Roughness.jpg` | 154952 | `60882923fca1fa0a1cb4f250fdd8e2b4b779fa508c1193f61436f484461ae51c` |
| `assets/models/reef/brain-coral.glb` | 519752 | `162568c7bf52ccf30b298f3afa93bf070a3caeaa463f623c106444a94eec01c1` |
| `assets/models/reef/brain-coral_coral_set_lod0_color.png` | 272654 | `8ba646e9aa519784e37ec71d33355cdb09d3a81d2891f377460e06781acd3ed4` |
| `assets/models/reef/brain-coral_coral_set_lod0_normal.png` | 153101 | `3ddb256b82abcbe7621bf22628ad2ce3f6e6fafb1f298e8fe971e089476b8a3a` |
| `assets/models/reef/brain-coral_coral_set_lod0_orm.png` | 27408 | `9d20d3eabeaa083829fcad20e57140c159c1fe084a71d4d17469c6e5b435fe7b` |
| `assets/models/reef/staghorn-coral.glb` | 1588052 | `8060adb46befdc4d1f2dc9e64e71fc55de7afebd51d667ab29f2bd470d6b91b0` |
| `assets/models/reef/staghorn-coral_coral_set_lod0_color.png` | 693313 | `bc6deb59693975d298705208882a9326c89a421009c79141b13bc705445e4090` |
| `assets/models/reef/staghorn-coral_coral_set_lod0_normal.png` | 462137 | `9ce6a17c1e192c346c2ffdf39f2c0d6f2051e700b30f48945bb5c6220d9c534f` |
| `assets/models/reef/staghorn-coral_coral_set_lod0_orm.png` | 83466 | `14bd6583c7eafd269fb5fb2e039446c2d5141cc65686f0721daeb84614f825fc` |

## 白沙湾船体替换

- [tevy · Rowing Boat](https://tevy.dev/models/rowboat)，CC0 v1 LOD0，上游 SHA‑256 `a31e3d867dd98a7b0bebfc88dc08982229ef5280deab003750f6678e0ebc9764`。工程保留兼容解压 GLB 及导出的材质贴图。它不是摄影测量或木质帆船；采用有船舷和木座板的磨损玻璃钢小艇。隐藏伸出的桨；不改存档和航线控制。

| Path | Bytes | SHA-256 |
|---|---:|---|
| `assets/models/coast/rowboat.glb` | 1043624 | `77b3fd5d1bbdb2a9c09e736358abb79093ac8aa459554552adb5c530f498cc7a` |
| `assets/models/coast/rowboat_rowboat0_color.png` | 516555 | `fa0a34529bc145643744b3c1d3002ef8f13c2fc871e4b11e14f13f92a0e2a6a5` |
| `assets/models/coast/rowboat_rowboat0_normal.png` | 199371 | `4b7e85a2ffb110c1c9a6a94ad868aa204d7f21c7ea8244179d924d23bf13e586` |
| `assets/models/coast/rowboat_rowboat0_orm.png` | 65486 | `965a391d952d8db13beb011db7431bbc73e9f830f972a71395424dafe909dce5` |

## Offshore limestone stack candidate

- [tevy · Sea Stack](https://tevy.dev/models/sea-stack), CC0 1.0; pinned source [v1 LOD1](https://tevy.dev/models/sea-stack/v1/lod1.glb), 894140 bytes; SHA-256 matches publisher metadata: `0bdf4d964d9b001c050e5538d1a4313d4c154b7974bc823820ea8847ae7a88c6`. Artist asset, not claimed as a photogrammetric scan. Meshopt decoded/dequantized and BasisU textures transcoded to lossless PNG for import; no mesh reauthoring. Godot 4.7.2 isolated import and scene instantiation verified 6,099 triangles (stack 5,000; stump 1,099); AABB minimum (-6.095, -1.229, -4.585) m and extents (20.580, 26.814, 12.722) m. No scene/default placement changed.

| Path | Bytes | SHA-256 |
|---|---:|---|
| `assets/models/coast/sea-stack.glb` | 2099796 | `88c7f14332c7be71fa4fc427aa1457c05bed0dfd13685f7c092078b6b53b53ff` |
| `assets/models/coast/sea-stack_sea_stack_stack_lod1_color.png` | 890204 | `febd5966dd1cc524651214467da8bc225371c9a9e2f7bdefe4c84a14238518e7` |
| `assets/models/coast/sea-stack_sea_stack_stack_lod1_normal.png` | 491070 | `943e48025b63f34ddbc421274e6ce642904d74121d07f7d88c56c6f07ea91aaf` |
| `assets/models/coast/sea-stack_sea_stack_stack_lod1_orm.png` | 98332 | `55242fe50bb110915922f8e05343b53bc2a5263638619633b910f27c43388def` |
| `assets/models/coast/sea-stack_sea_stack_stump_lod1_color.png` | 245718 | `f8b63f15342562326c62047620e04de7dbc4496b57156d6a3cf200fb94dec00e` |
| `assets/models/coast/sea-stack_sea_stack_stump_lod1_normal.png` | 123212 | `4ceafaf005c2c9abe45b19e3c30d4bc6195163461a40cf0fb3d666d38d165e66` |
| `assets/models/coast/sea-stack_sea_stack_stump_lod1_orm.png` | 25028 | `d2b74334be2af0e7c97512c1e718be7b87cd05e4b44577686ed74fee440ff6c0` |

## Measured offshore ridge (optional)

- `assets/models/coast/nihoa-measured-ridge.glb`: derived from NOAA NGS / OCM measured Nīhoa terrain. See [source credit, data caveats, bounds and reproducible recipe](art/NIHOA_RIDGE.md). Visual-only A/B; placed behind the optional measured-ridge flag.

| Path | Bytes | SHA-256 |
|---|---:|---|
| `assets/models/coast/nihoa-measured-ridge.glb` | 458344 | `d1d82cccbfd6d320e56aca78418443f8dddfb61ec2caec12316a2b3b243b459a` |

## Smithsonian whole staghorn specimen (optional reef mesh)

- [Acropora cervicornis, Smithsonian NMNH Invertebrate Zoology, USNM 74016](https://3d.si.edu/object/3d/acropora-cervicornis%3Add875177-c986-48e2-9468-8e58f01099d3), dry specimen collected at Finduvet Bajo, Quintana Roo, 1984. Smithsonian states the 3D media itself is public domain with attribution appreciated. Credit Smithsonian National Museum of Natural History and Smithsonian Digitization Program Office; this is not a living coral color reference.
- [Official Voyager document](https://3d-api.si.edu/content/document/dd875177-c986-48e2-9468-8e58f01099d3/document.json), exact whole-colony [Medium GLB](https://3d-api.si.edu/content/document/dd875177-c986-48e2-9468-8e58f01099d3/USNM_74016-150k-2048-medium.glb), 3,456,180 bytes, SHA-256 `290fac33623cc6c8f0e3ce3200afd4d0393cd14e005cdb4d5513555c3e431a09`. Draco decoded offline, official Voyager orientation applied, XY plane centered in Blender and lowest point used for +Y-up output pivot, 150k → 42k triangle collapse decimation, default metallic set to 0. Source UV atlas, color, AO, and normal retained; no new living tissue painted.
- `assets/models/reef/staghorn-smithsonian-74016.glb` derived SHA-256 `848c424acae2a6df297804f469575091ab91397e931f9f9bde8858834f06851e`, 42,000 triangles, 35,487 export vertices, approximately 0.283 × 0.203 × 0.202 m (X/Y/Z), min Y -0.000063 m after decimation. Isolated Godot import passed. An optional in-game test replaces three branch colonies on the existing shoulder; not final art.

| Path | Bytes | SHA-256 |
|---|---:|---|
| `assets/models/reef/staghorn-smithsonian-74016.glb` | 4336344 | `848c424acae2a6df297804f469575091ab91397e931f9f9bde8858834f06851e` |
| `assets/models/reef/staghorn-smithsonian-74016_Image_0.jpg` | 636931 | `565b6502418375dfe25be6e8159dab7377e2e8245a4e4eab4a58f55d65482ef7` |
| `assets/models/reef/staghorn-smithsonian-74016_Image_1.jpg` | 643965 | `dae1abf19ea879621ca64490e3bdcba1f1217699d4351636bdfb08a3ac38d0f6` |
| `assets/models/reef/staghorn-smithsonian-74016_Image_2.jpg` | 1666104 | `77db53e314dd13ad5ddd3158bbc95b92d06963e61c29dee039001d3964cb3ae4` |


## Salt-edge seagrape (optional dry shoreline)

- Original stylized botanical geometry, not a scan or photogrammetry. Generated in Blender 4.3.2 with deterministic seed 713 for the V2 shape; V3 retains that shape, 176 alternating leaf shells, curved woody stems and raised leaf veins. 38,148 triangles, three material surfaces, approximately 1.48 × 1.39 m plan and 0.64 m above the pivot, with roots extending 0.07 m below. Linear glTF COLOR_0 retained. Leaf roughness .79.
- Leaf surface detail adapted from **Forest & Kim Starr**, [Coccoloba uvifera, Starr 080601-5069](https://commons.wikimedia.org/wiki/File:Starr_080601-5069_Coccoloba_uvifera.jpg), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Source SHA-256 `e948bf1cb866ee9e72384c5708fc93a0a09d81921cce1a8d10cca0069b24b16b`. Adaptation: unobstructed interior crop, low-frequency lighting removal, subtle green tint and mapping over original leaf vertex colors. No full photograph, complete traced leaf, or aligned photographic midrib included.
- Imported as one visual-only cove shrub at X=-17, Z=18 only when `--coast-reef-shoulder` is set. No collision, gameplay object, or shipping-default change. Godot-extracted derivative texture is registered separately below.

| Path | Bytes | SHA-256 |
|---|---:|---|
| `assets/models/coast/salt-edge-seagrape-v3.glb` | 1411644 | `ac82559e3d916deda5e38b54fcaaf4f8ffe4b54605ea65ad17572da692d7ce40` |
| `assets/models/coast/salt-edge-seagrape-v3_Starr 5069 interior crop derivative.png` | 61448 | `a1b9d9a1cab7f8dbd6f0ee823189e9b4ed5de16b455e51e074fdf601eb2eb778` |

## 古港柏树 · 可选写实对照，不是正式素材验收

- [tevy · Mature Italian Cypress](https://tevy.dev/models/italian-cypress-mature)，2026-11-07 v1 LOD0，原作者 tevy，[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。[固定原件](https://tevy.dev/models/italian-cypress-mature/v1/lod0.glb) SHA-256 `f5ae45200909beb774d19f74acdf2453ab8ff74acff766eae54b559929192e7d`。
- Godot 兼容资源 `assets/models/coast/tevy-italian-cypress-mature-v1-lod0.glb`，6,533,880 bytes，SHA-256 `0cd89f146f22a5b36667f473ca642973f42c4b79353fcecba33cdf8c786f89be`；解压 meshopt、去量化并把嵌入 KTX2 转 PNG，不换轮廓、UV 和材质。Godot 提取的四个紧随 GLB 的 PNG 与项目导入参数属于同件资源。
- 只有 `--tevy-cypress` 才在第 0 / 4 / 6 号原树位置使用同一静态替代模型。底部对准原树根、三维尺寸用原生资产高度归一，仍用原 pose。26,578 三角面 / 4 个材质面，不用于远处整片树林。叶片是 2K 纹理驱动的双面裁切（阈值 0.5），不是每片叶显式几何；枝叶裁切、阴影和中远景闪烁仍须实机验收，默认原创树保留。
- 同作者同版本 [LOD1 原件](https://tevy.dev/models/italian-cypress-mature/v1/lod1.glb)，1,240,640 bytes，SHA-256 `2f784cfa42261e1326d979fa3d351056040995c12abd76b8a62c32ea3b21e27c`；兼容副本 `assets/models/coast/tevy-italian-cypress-mature-v1-lod1.glb`，2,611,840 bytes，SHA-256 `d75b77881976f30c0e8d85095629ee7ad75972466c1364d66a07603a98ba3b36`。保留作者的 14,388 三角面、768×704 叶片颜色／384×352 法线和 0.5 双面裁切。仅 `--tevy-cypress-lod1` 对照，旧版和当前原创备选保持不变。

| 相对文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `assets/models/coast/tevy-italian-cypress-mature-v1-lod0.glb` | 6533880 | `0cd89f146f22a5b36667f473ca642973f42c4b79353fcecba33cdf8c786f89be` |
| `assets/models/coast/tevy-italian-cypress-mature-v1-lod0_cypress_bark_color.png` | 1093963 | `0fa93a175ed6089a4adf6520a2f65d7fbd3f94aec9b84c1fff28296c28cd50e9` |
| `assets/models/coast/tevy-italian-cypress-mature-v1-lod0_cypress_bark_normal.png` | 1237775 | `c3c88db185972d8bbf0b85af02dadce2ca4d545ff30d8c3cb7cfd05b2f73d0f7` |
| `assets/models/coast/tevy-italian-cypress-mature-v1-lod0_cypress_leaves_color.png` | 1162883 | `ab5e55984e88ffaf723e5ab66d87ede1237b403e3a8fc25267b0effc4772d1a7` |
| `assets/models/coast/tevy-italian-cypress-mature-v1-lod0_cypress_leaves_normal.png` | 222096 | `cf8852333a5dccfe8a8be03961bfa361c85ecadfb7751e75a7c35f0c3d263cb3` |
| `assets/models/coast/tevy-italian-cypress-mature-v1-lod1.glb` | 2611840 | `d75b77881976f30c0e8d85095629ee7ad75972466c1364d66a07603a98ba3b36` |
| `assets/models/coast/tevy-italian-cypress-mature-v1-lod1_cypress_bark_color_512.png` | 371443 | `223e48836f547f665565579345db01144eb64c2843663a63ddd419181faaeab5` |
| `assets/models/coast/tevy-italian-cypress-mature-v1-lod1_cypress_bark_normal_512.png` | 360172 | `a2aca5608170badf725f040d27c918816001fe3eba74a709a4b4ccc4971c189a` |
| `assets/models/coast/tevy-italian-cypress-mature-v1-lod1_cypress_leaves_color_1024.png` | 259799 | `8d2c13a6093073cbeef243342064fce6a0595d6f5b51241b6dc27c3e7535fe07` |
| `assets/models/coast/tevy-italian-cypress-mature-v1-lod1_cypress_leaves_normal.png` | 114333 | `2083e8cdc18a1ed5ff3f6e9e109d278d5c661afa072b0f019f0ec39985a5a4fe` |

## 白沙湾上缘 · 厚藤（railroad vine）两处试摆

原始生成网格，物种参考 *Ipomoea pes-caprae* subsp. *brasiliensis*（[UF/IFAS 海岸沙丘馆藏说明](https://ask.ifas.ufl.edu/publication/SG173)）。叶材质的两张底图皆源自 Forest & Kim Starr，Plants of Hawaii，2008-06-14，[080614-8950 照片](https://commons.wikimedia.org/wiki/File:Starr_080614-8950_Ipomoea_pes-caprae_subsp._brasiliensis.jpg)，[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)。原始 JPEG SHA-256 `1d94e792ae010d24e59e8f18bf257d671187f56adb1deb5edf33bf80f1ff3731`。更改：取两块叶片内部裁片、缩放、减弱原照光照、重调颜色、添加淡中脉；未复用背景、照片轮廓或透明剪影。

| 工程文件 | 字节 | SHA-256 |
|---|---:|---|
| `assets/models/coast/railroad-vine-patch.glb` | 498928 | `677d9d451afbbff410ff760ad10ee19a1cb714cf99fe8cc835bb40dcc34cb78d` |
| `assets/models/coast/railroad-vine-patch_railroad-leaf-0.png` | 140121 | `bd8282dadbb73e4aad725c4e7816bb46b899fa4c0f6b9bc28a2d244ee9764f6e` |
| `assets/models/coast/railroad-vine-patch_railroad-leaf-1.png` | 132621 | `825f96bfdbe585f680072a1d2d2daf7b3ea1b31bbbbbb23c5900dea64e1073e4` |

运行只在 `--white-sand-bay --shore-dune-vines` 的上部干沙区域加入两处矮伏蔓生网格，叶子哑光且不透明，不加花／不铺绿毯。对照不是整片白沙湾正式美术。

## 画质升级 2026-11-26 · ambientCG CC0 扫描材质

来源：[ambientCG](https://ambientcg.com)，全部为 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)，可商用、无需署名。下载 2K-JPG 包，工程只保留 Color / NormalGL / Roughness / AmbientOcclusion / Displacement 五张图，未修改像素。用于 Forward+ 写实地形（`game/regions/realistic_ground.gdshader`）。

| 资产 | 用途 | 原压缩包 SHA-256 |
|---|---|---|
| [Ground093C](https://ambientcg.com/view?id=Ground093C) | 干沙滩 | `7f0223582641a1407ff6050029ed46ad3c4e66f21a15ffb51880d092617f9ecf` |
| [Ground080](https://ambientcg.com/view?id=Ground080) | 湿沙 | `7b8593f653a782eaa31e3cd504594b3eb7f940a742b11d91681ae28c7914f67f` |
| [Ground102](https://ambientcg.com/view?id=Ground102) | 压实土路/村落地面 | `1de6ff2531f524bad88aa3b8497dca920790c611f1b4a442f225b6c2ab5cf0ad` |
| [Ground037](https://ambientcg.com/view?id=Ground037) | 干草灌丛土 | `defa9f880ec692eb3ef5435fd7bc7b8721c0d577f7824ea18ac68537f01ab65b` |
| [Rock029](https://ambientcg.com/view?id=Rock029) | 红褐岩壁（坡面三向投影） | `88ae30780d19bda3577503df76fda3e2e1c01076f1e76a1d76d6dcd630d48fe2` |
| [Plaster007](https://ambientcg.com/view?id=Plaster007) | 旧石灰墙（预留，尚未接入） | `3dab115cfc492ca0ca0e2ec989a9dd1ccb3681b76c3eb3d0ac069192998a231c` |

| Path | Bytes | SHA-256 |
|---|---:|---|
| `assets/materials/source/acg/Ground037/AmbientOcclusion.jpg` | 2102448 | `f8529644aff137ccc4566b7304b3e55b97bc4a8a1ada3aa92d4f5f42dac6e687` |
| `assets/materials/source/acg/Ground037/Color.jpg` | 8674228 | `86af35a54593548543a291a54bddfd3568fd90268f8f65d0f8e743b37d714782` |
| `assets/materials/source/acg/Ground037/Displacement.jpg` | 1721182 | `265716730968d421d685209f8155d65f3d4502e98ecd07d87ac514e5baa3762d` |
| `assets/materials/source/acg/Ground037/NormalGL.jpg` | 10341826 | `99743f03f5f818d4a0ee3dca289d5c6f125b1e05f1e624a541455e2f7fb29eec` |
| `assets/materials/source/acg/Ground037/Roughness.jpg` | 3058522 | `5484c117706e5937afa103c82795cbacb6c3b76d1a056b47942ca91d00efbbb9` |
| `assets/materials/source/acg/Ground080/AmbientOcclusion.jpg` | 2342811 | `8760d86ed78bbb82b9875700f8208fd4d91f83d124e83e2f24aab5d730edb029` |
| `assets/materials/source/acg/Ground080/Color.jpg` | 4698184 | `1be49b1728e2f43a04b7ea59f5ff646483b41d110d362de27fa49a3fa11c2106` |
| `assets/materials/source/acg/Ground080/Displacement.jpg` | 1048505 | `35620ed209389abcf1b7680c6e077306ff16a71e36058617d103331c4083d823` |
| `assets/materials/source/acg/Ground080/NormalGL.jpg` | 6646952 | `3b850541cd1d3757f43b6673ede5eb862ff2de72b3d93a600b3798c531eeb95f` |
| `assets/materials/source/acg/Ground080/Roughness.jpg` | 2045452 | `773546e350717f45c9a1597d459cbaac6c1059bc390e20ab79a56f40ee73f0fc` |
| `assets/materials/source/acg/Ground093C/AmbientOcclusion.jpg` | 840313 | `b327c1c436e1cdf40e85c71ea0dacac4beb647c9e54a1962a95887ba044298a6` |
| `assets/materials/source/acg/Ground093C/Color.jpg` | 3171833 | `7a814c8d4fe2fc894dcc5426f1b8919f960ce844a3dd5cd98d6ba1a12fb6193f` |
| `assets/materials/source/acg/Ground093C/Displacement.jpg` | 881743 | `60f82c56f455b86c16102a870744096dbf25c51888ce33ea18e4de95cb1c784b` |
| `assets/materials/source/acg/Ground093C/NormalGL.jpg` | 4846681 | `254828003997c04de657fe9109bb5dae7eeeff61abb6315c4c8a4dfdf79f65fc` |
| `assets/materials/source/acg/Ground093C/Roughness.jpg` | 2738542 | `ab402c7d1c773b26a860d8b0e976407a0663ea3b509d45ba7a26ea9baaeca707` |
| `assets/materials/source/acg/Ground102/AmbientOcclusion.jpg` | 3191586 | `dfb059805631b0d6cc88a6092531dea7e19b9a5306e0976f978f0d7a98f35191` |
| `assets/materials/source/acg/Ground102/Color.jpg` | 5822038 | `5d079b1336a36d53d461e573fd2a10afde19c3f920b93c751077ad5b53596d1d` |
| `assets/materials/source/acg/Ground102/Displacement.jpg` | 1204078 | `a0f6d413ca6375499a1325952d9a869d4f3c737581370472d16d37025ad6b412` |
| `assets/materials/source/acg/Ground102/NormalGL.jpg` | 7256863 | `9ce680457a05bc2d291d243c0db9b5cc7dd31f555d7aabf0dbd484344ef8a483` |
| `assets/materials/source/acg/Ground102/Roughness.jpg` | 2940587 | `a41ce60f44fb910cb72f3321d6e3214dcf38222a9224a6beb77ea815370b851b` |
| `assets/materials/source/acg/Plaster007/AmbientOcclusion.jpg` | 2652009 | `407018b4272f2fc0aaadee7e8d20e8ca3bcc15bb9adce9820cf3ea4a436ed469` |
| `assets/materials/source/acg/Plaster007/Color.jpg` | 4573950 | `8beca526f03dfaa073a806d1adbab4a4134892914a409c023fddafeb6b970b23` |
| `assets/materials/source/acg/Plaster007/Displacement.jpg` | 1385453 | `a7a925ddd21a96a12747b00d0091023564153768392721db52aeea7719044715` |
| `assets/materials/source/acg/Plaster007/NormalGL.jpg` | 7421342 | `632b817ad9bf49ba53be50450cba0cbebd115d7b50588cbffcde7eb0032f89ac` |
| `assets/materials/source/acg/Plaster007/Roughness.jpg` | 2941802 | `77844313b7f1b67bd86c7c10bc9e53377511812eeedd1e32242a060f4c3b9d86` |
| `assets/materials/source/acg/Rock029/AmbientOcclusion.jpg` | 2073150 | `6ace46d7e10b47dda4341ab93a1923d79ba2de2ec40b1ce28bdfd12c1b7e326d` |
| `assets/materials/source/acg/Rock029/Color.jpg` | 6431872 | `9e6d95f5a5859109ee8ae04222de499e1761cfe1a39411f95676a59e79657753` |
| `assets/materials/source/acg/Rock029/Displacement.jpg` | 811546 | `136f488d381e7031da7819b61df6a81bf92ab1337f2a6552a11963e4a0d8d7d3` |
| `assets/materials/source/acg/Rock029/NormalGL.jpg` | 10138137 | `7fabd41db3f6a6a19053191d5a518031d22b52fc7dc3cbd81794d2484e80cb92` |
| `assets/materials/source/acg/Rock029/Roughness.jpg` | 2324777 | `ecf17721cc8af9565904d9fef7ce7e0017e1241b8254b9d45562ecfcb6cd1181` |

## 画质升级第二批 2026-11-26 · tevy CC0 模型（植被、岩石、水下生物）

来源：[tevy.dev](https://tevy.dev)，每件均标注 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。下载 v1 `lod0.glb`。用 @gltf-transform（core/extensions/functions + meshoptimizer 解码器）解压 EXT_meshopt_compression 并去量化，形状、UV、材质和 KTX2 纹理均未改动；Godot 导入时把 KTX2 提取为同名 PNG，许可与原件相同。仅在 Forward+ 窗口模式下由 `game/regions/forward_dressing.gd` 作为纯视觉布景使用（无碰撞）。

| 模型 | 上游 lod0 SHA-256 | 工程内解码 GLB SHA-256 |
|---|---|---|
| [agave-rosette](https://tevy.dev/models/agave-rosette) → `assets/models/nature/agave-rosette.glb` | `c02cf94e5539eadc946f43b2d0d2bbb14abf122769c757fe58092a22d8150c04` | `3812fe2107a009ac597fbc63bfd6b84f6c811cec3d11ca724df0b609c8d7c782` |
| [black-sea-urchin](https://tevy.dev/models/black-sea-urchin) → `assets/models/marine/black-sea-urchin.glb` | `0f678e910ab17269d98e4ed245df389ca8079d56ddb6f310e34e0a1ea0d96bbb` | `6feb00c0eeecd58b97f6a4e4a5f6b91c60e63253305e87ba65b137ce82c2aa42` |
| [dead-thornbush](https://tevy.dev/models/dead-thornbush) → `assets/models/nature/dead-thornbush.glb` | `7974d7cfb536dd8fc491c33201dd249f7313567c480a13fdb96daa37c5a1c790` | `a680e22733464f36fc3b6443f3ccbf96642d01027c2b8b1dec319b54cbce2e8f` |
| [grass-clump](https://tevy.dev/models/grass-clump) → `assets/models/nature/grass-clump.glb` | `c29abb5fec295815a295a92df096ceb0522e72c43d0bda3d7e7b4f4363ca4fb3` | `232d93242bfc1128ec6b7a63120acf2d44ab7c4e8653c46f915ec9c8e31325fa` |
| [half-buried-boulder](https://tevy.dev/models/half-buried-boulder) → `assets/models/nature/half-buried-boulder.glb` | `54f728c378ab31533f703bb176b7d17136e8bfa89f2979ef3f74e07dd7ae1928` | `374a5aba01f9bd5c3b1faeb5e6020cdf0c171376284a262e91712dc31e80bd5a` |
| [italian-cypress-mature](https://tevy.dev/models/italian-cypress-mature) → `assets/models/nature/italian-cypress-mature.glb` | `f5ae45200909beb774d19f74acdf2453ab8ff74acff766eae54b559929192e7d` | `30062b8c7c8f9a00686811d8278f4dcf4562e96d348a689c612069a0d700bf32` |
| [italian-cypress-young](https://tevy.dev/models/italian-cypress-young) → `assets/models/nature/italian-cypress-young.glb` | `cbd09ebe7a3fcef5e745481ea35c62567460560305092814555695971a22a831` | `be2cbb6bf7cb47c2d3a8b029f27591acfdd1f629ff5796301a58dad721252361` |
| [juniper-shrub](https://tevy.dev/models/juniper-shrub) → `assets/models/nature/juniper-shrub.glb` | `03ad06d536ea3d36d9e320d7f104f335b46ac81a489b0145e51965b0b99bd8c9` | `ad65376bacb7ea8569d29b00f195985eeae30d98a35c949f62386c3494bc97b2` |
| [kelp-stalk](https://tevy.dev/models/kelp-stalk) → `assets/models/marine/kelp-stalk.glb` | `6b35a2549ec6aeff7328f0afada0959e6225286573ad22769b809a87c78dcf50` | `b2f9aa38b70107dbd19a41d4e6d8d3e1ebea2431b32d595cfb49999e69a54025` |
| [knobbed-conch-shell](https://tevy.dev/models/knobbed-conch-shell) → `assets/models/marine/knobbed-conch-shell.glb` | `7b18419bf1be78f161558e22cf983eace636d1632d5f52bb746ebc4add950e2c` | `af2acd0830efcf0a3572ed68be2ebe50a565066398bb4c55ac2236a3abf9ffa0` |
| [lavender-clump](https://tevy.dev/models/lavender-clump) → `assets/models/nature/lavender-clump.glb` | `488c37de06ca62cf60d2ae332247769d9985098cbb4656ca17a6e8870f26d9f8` | `e67242df7c79b1814bdf3beafd2d22e1c0bf3da935a907a6bd41830e3f05112f` |
| [limestone-boulder-flat](https://tevy.dev/models/limestone-boulder-flat) → `assets/models/nature/limestone-boulder-flat.glb` | `971a5324d776a52fd0294ac94ef11cdbfff96bed5f19436b3c8b7b35031b3fa6` | `abb6373bedc9c98c848b79d2b76b9768e3ba9aab44f76eaa0ff2385a8c376df5` |
| [limestone-boulder-large](https://tevy.dev/models/limestone-boulder-large) → `assets/models/nature/limestone-boulder-large.glb` | `9b2f2c7ee213cb07d77cdc65e5c6cc29c338890290bd44fbfa1ba7716a0160ab` | `90067d0d302a72e74400fa921335d763031ccec1c0adc38a9030dfc8ee2b0953` |
| [limestone-boulder-medium](https://tevy.dev/models/limestone-boulder-medium) → `assets/models/nature/limestone-boulder-medium.glb` | `7890f8da7f1a2b3099a599679d3630d4320ba715b975168ce26abdb0ac895f2c` | `08f8677c52ff5c075db49a5d12749e195f8684bb3ef4c371f3fedb169609dea4` |
| [manta-ray](https://tevy.dev/models/manta-ray) → `assets/models/marine/manta-ray.glb` | `ba1f60c897ed04f2aa90461cbfab4bf88c5f3f23bf9cad33dd1fa088c3f2dad4` | `3e0b098ebf763cdcfef3d343a33abef0c6cb3410a3eaa2f314d3e988016d1fe9` |
| [olive-tree](https://tevy.dev/models/olive-tree) → `assets/models/nature/olive-tree.glb` | `349798b201f5754e2028b7eed7020a51e7fc75ac84bb8691907b899047366eba` | `1ef5676c5f2d6e095ebd22e1109daf8399b4f33215d836f243f9576d6a3db84c` |
| [open-clam-shell](https://tevy.dev/models/open-clam-shell) → `assets/models/marine/open-clam-shell.glb` | `92960a46a26b57acc746d8e44b5da98c0ac5c2ad50123cc56a3adf2ad3bbaed5` | `7b55434e14735e392cd750f7dbba4a46e3c8373c1f9e4c783e90cfe8cef4c2cf` |
| [orange-starfish](https://tevy.dev/models/orange-starfish) → `assets/models/marine/orange-starfish.glb` | `9228dc41dc35adfb8be2682ce19f7c1ea97b725505bd61276a4743c0d1ab7b01` | `64ad0cd961a3dcb2d129a46fb03b5815a6232b7a24d581c7bf9d2ffbeeaebb30` |
| [prickly-pear-cactus-large](https://tevy.dev/models/prickly-pear-cactus-large) → `assets/models/nature/prickly-pear-cactus-large.glb` | `0d9d52d670b854098f6a0216a33b2a0c6b5ba3593ae1ed48afd3599000c2f80a` | `b96c457fadb36b499a9cba7a1206389ee3d1335c310c7552b4acc9dd9f7f981d` |
| [prickly-pear-cactus-small](https://tevy.dev/models/prickly-pear-cactus-small) → `assets/models/nature/prickly-pear-cactus-small.glb` | `d560993b2838a8180645756b90de70c539cf06f6c0793ee4aa3bbd8df0241040` | `27f991a8ccb94c6e782f39a4333b3831d441c7f5c5ecb2b9d8bb0148dc1efd00` |
| [purple-sea-fan](https://tevy.dev/models/purple-sea-fan) → `assets/models/marine/purple-sea-fan.glb` | `4e9edd2caf67e292f19c5c33cc50de991f1dfac9bdc5924e617077fbb85d7794` | `b1a4978c8d8f7169971d7bea7aec56bd3f5d5205107c0b4ffb12085f217dd7ff` |
| [red-oat-grass-clump](https://tevy.dev/models/red-oat-grass-clump) → `assets/models/nature/red-oat-grass-clump.glb` | `ec0a0519ac57da7654c25511ed29e4f03bfd3b7ebe641f6be75c6ce6b3b454f1` | `3d49f4f1c9b209e63b276a2b38d0b5707bfcb3c6c35683862f43cd3de9f11c38` |
| [reef-rock-large](https://tevy.dev/models/reef-rock-large) → `assets/models/marine/reef-rock-large.glb` | `cc128c96011a29f9ae63ac7f17d07d50e57827e0293eb49f929a5d60375b4d1b` | `5112f758f9b93dc9d1a28b66fadc7e9a3f970d2048a7b7aff5bcd7b6ea82bccf` |
| [reef-rock-medium](https://tevy.dev/models/reef-rock-medium) → `assets/models/marine/reef-rock-medium.glb` | `7c15e1dec3ee143fde557f82ff87b43d0b4b15e7068f1ee73e267cb5cd37db9e` | `618586600774fafc386cfe521fe6b58d28e476fd47835d97120473c49a80e1af` |
| [reef-rock-small](https://tevy.dev/models/reef-rock-small) → `assets/models/marine/reef-rock-small.glb` | `924f6cdf648323d9f9e3a835f7108b69b8ee66ed0ca40863cd4e1f9588cf77c9` | `ecb728be3f1f0208b842857f62b703d3e2f835e0d49ead9f914378ed34952cf4` |
| [rock-outcrop](https://tevy.dev/models/rock-outcrop) → `assets/models/nature/rock-outcrop.glb` | `e2391d6867fa95d98fbcea08f9c3141495946b528c3e19f2894332442f96f287` | `5343327f6b1e924c4c1d0b8250eca156ab3cd899becba1d075168841885743db` |
| [sea-anemone](https://tevy.dev/models/sea-anemone) → `assets/models/marine/sea-anemone.glb` | `81f8b22d61fd7357c2d52556af3f687252fb7dae73d1a497f52959f6630a6d17` | `7bb17afba91af44ae10833d766b6721118e98c4da426acce698e6fed7221b3d0` |
| [sea-turtle](https://tevy.dev/models/sea-turtle) → `assets/models/marine/sea-turtle.glb` | `8932a28e5270bc216185de3dcd5df6ff2cca525bd4ba2e496101bc403dbf6daa` | `489d11cc42026619270778889f45b5b6b1e259853a3277b67174ee616a5282cd` |
| [shore-stones](https://tevy.dev/models/shore-stones) → `assets/models/nature/shore-stones.glb` | `b110bd6438e8cc72c18dcebfcfd52544440891948ea347e1e3d35b9829ec7c01` | `eb95ee7c17225f55a0574bf473d7b4fd27411df021efe8ae27b66d1fafcc00bf` |
| [table-coral](https://tevy.dev/models/table-coral) → `assets/models/marine/table-coral.glb` | `41a9b8d4238bae7350ce357aa8a8b21d926a1805a1a941c9870bfebde70d67ea` | `1f28f0756582e60c592a10922f85d15746ce31c390beb91137bc1a7bb7dfe663` |
| [thatching-grass-tussock](https://tevy.dev/models/thatching-grass-tussock) → `assets/models/nature/thatching-grass-tussock.glb` | `29981ada7cd8dd39f51c1e533fcc0fd0020fbfd57b4d754cc95d5ce89956c91d` | `2b5d10293359416d8352f1c366cf8b76b949849efd21da86605f02720f72c173` |
| [yellow-vase-sponge](https://tevy.dev/models/yellow-vase-sponge) → `assets/models/marine/yellow-vase-sponge.glb` | `a23ec88fafccdf00bea9d750e781f5907791594822816876bde3e8a93a837cbc` | `4d98b9376f4f42a08720dc55b0c7c41292b8b3881458de9433a1282e4451b648` |

## 人物、动物与岛屿道具 2026-11-26 · tevy CC0 模型

来源：[tevy.dev](https://tevy.dev)，每件页面标注 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。下载 v1 `lod0.glb`，用 @gltf-transform 解压 meshopt 并去量化，网格、骨骼、动画和纹理未改；Godot 导入时提取同名贴图。游戏内对部分人物、猪、野兔和沉船做了运行时着色，野猪的獠牙和人物挥砍动作由代码添加。页面标注日期以下载时为准。

| 模型 | 上游 lod0 SHA-256 | 工程内 GLB SHA-256 | 字节 |
|---|---|---|---:|
| [battle-axe](https://tevy.dev/models/battle-axe) → `assets/models/tevy/battle-axe.glb` | `5e5be40a4080e8b28574cdb8010c5f296a7e17f89bc57d09a1a46cc33c03ca9b` | `6d770cc263ef33567322e1b681db0b83f35c822e8619d9ddef917eb924c08534` | 1244068 |
| [burn-barrel](https://tevy.dev/models/burn-barrel) → `assets/models/tevy/burn-barrel.glb` | `b71f61be9168edc45f57c487de558c258003518956f5d159b1d3c83ebd562570` | `e6ec5acf1b6729a915e663506373a76e35e90cc9a8d078a54f61ed7d6e4b83f5` | 496944 |
| [camp-hatchet](https://tevy.dev/models/camp-hatchet) → `assets/models/tevy/camp-hatchet.glb` | `4c619c7cfd6b6763eca7276f19a4f829362817e5b46b110e433cc19fd9b6c44e` | `be2a427927b2cf522804a0f8e7115669124b17885e54fb862dd1a328a938ed19` | 185772 |
| [campfire-ring](https://tevy.dev/models/campfire-ring) → `assets/models/tevy/campfire-ring.glb` | `bc7bc82d9132620fdf2d1ba864ba95008ac64ef2d4bc763d15a6cfb8417028c7` | `9f7dc1208e880d63db82adb80a46c54cc281256ac3ea42a74e93d5feb7b62b3c` | 1134672 |
| [camping-tent](https://tevy.dev/models/camping-tent) → `assets/models/tevy/camping-tent.glb` | `36328d52c372cc33e17c19674ff2d873a6f342c8e9f758e667a2897eac71099c` | `f2b0d06c408488e0a781bfb5693e6d7356cc5b4ed8dbd90ccd7979815cd86161` | 657364 |
| [casual-walker](https://tevy.dev/models/casual-walker) → `assets/models/tevy/casual-walker.glb` | `60f7fec2c35fc46b848d99da4c67f43213eea6d8464aa05ac683ffacf2a576d7` | `c7cff5261594690ee49c67ec79dbcdfdd83f9f91ab55c47c8edbcfb13c04a179` | 2701216 |
| [cold-war-bunker-blast-door](https://tevy.dev/models/cold-war-bunker-blast-door) → `assets/models/tevy/cold-war-bunker-blast-door.glb` | `bd2ffa290c150ff4cf41eb72da53aa7c5a915e956b43a8d66596b181bd78f5c3` | `4deba16e43b65452a448c11d9ddd1e98b01018cd7609b17ae2b829b136a451e7` | 2044552 |
| [flat-bottom-boat](https://tevy.dev/models/flat-bottom-boat) → `assets/models/tevy/flat-bottom-boat.glb` | `03cdbcf3beef64627ba8eb9bc25684199c33d46a64d99f3afba701ef7de8815d` | `1f5418fb599b9ae826f381e84a0e93f0b37841e5c493fed942d592bf199a08ae` | 906528 |
| [handheld-torch](https://tevy.dev/models/handheld-torch) → `assets/models/tevy/handheld-torch.glb` | `9f3c4af02b4d6fd7cc61a67ddee24a9403244e1fee720cfa7abe993a36ac47d8` | `dc6b6a2c6e6df077b54283d68b3ee445a74f1ea7a6718d52be83bb5b31879a14` | 1398204 |
| [hiker](https://tevy.dev/models/hiker) → `assets/models/tevy/hiker.glb` | `b9501891adfc528f7c5d33271a71b4cdb183371b30353892eb239ceb0e3d33fd` | `30db4696a63baac050208abfc870916a9d79bce2537959bb4ded25738115dd1e` | 2519568 |
| [mountain-hare](https://tevy.dev/models/mountain-hare) → `assets/models/tevy/mountain-hare.glb` | `acf4fda3777b4b7a7eb95c36e74f2d6e3e8ca5b38d30e549a6fc1fd06fff87bb` | `db712fcf17216b07308fe1142cab4b9e9ff65effdbb866be8d5c32d14cc8622a` | 762472 |
| [pig](https://tevy.dev/models/pig) → `assets/models/tevy/pig.glb` | `38030debd73aab864eb458ac70b4add4de776b76db84a44e539f63a2f80985ae` | `ef71133754d2e638f080881bb7464834e3196dc1a3f239a25ee5c9f4df68f661` | 2294096 |
| [road-worker](https://tevy.dev/models/road-worker) → `assets/models/tevy/road-worker.glb` | `5848e10e10f67492467ac8186e99b95f40594e33966de255ed8a83192afd1ae5` | `f766ffd46916f47ad6af0cea8001b32e55df3cc3b106c23c1b2e7b6ba432ed68` | 2567364 |
| [shipwreck-bow](https://tevy.dev/models/shipwreck-bow) → `assets/models/tevy/shipwreck-bow.glb` | `4db9f5ca7e07ff8109298e003b15f41e16cbd528aeda6b09dbe51326f95754fc` | `f1e0d3781a3d0eab8acee851c4f5fa03e3c3ae60ae4d824a0d6bb2a2acf41251` | 3211740 |
| [shipwreck-midship](https://tevy.dev/models/shipwreck-midship) → `assets/models/tevy/shipwreck-midship.glb` | `701be521d29ac9b7cac30ab12d3c1e5e3a4434c8a80ef509e2fb6410911afa6d` | `6b767ae45decad5cb22ebb52fd00ab965c9de0ce54a407ffbe62d2997c60045c` | 2977328 |
| [shipwreck-stern](https://tevy.dev/models/shipwreck-stern) → `assets/models/tevy/shipwreck-stern.glb` | `21d5ea9c2d09c8969425520f739cc7a627a409fbd80734b51c72813a1a556321` | `a21749ee1027d742331c61bffeac43c863bb3ca77bc4ab8506b90341a92eeebc` | 3458320 |
| [treasure-chest](https://tevy.dev/models/treasure-chest) → `assets/models/tevy/treasure-chest.glb` | `ae4250ae2dd99b1f389ce68c3840e85f1c1ecbc9571e26b8bf850db8e0e42e3b` | `471b1ef12cece6c303b3f6e3aa41cc6d844ca6395d1f943fd53c8ab66f7647cd` | 1886064 |
| [watchtower-scrap](https://tevy.dev/models/watchtower-scrap) → `assets/models/tevy/watchtower-scrap.glb` | `f4e9e5bba98a9a2a4435eadeecd92f71503e024c8938a153d26a94632df03731` | `cb8b73ca18bba61232ed83cd8aa4520bbb7f1135d4ba6274c9ae0b38f5eeff07` | 3624788 |
| [wooden-barrel](https://tevy.dev/models/wooden-barrel) → `assets/models/tevy/wooden-barrel.glb` | `d838dbbca85e4bd9593c60c9bd02815d8c0ad8b8c60f3e758c59d63c7b1d4da3` | `f7776e6ffc813c6fe3816db62086ea92da78ad90f44eac72034b2c985da79056` | 1437848 |
| [wooden-crate](https://tevy.dev/models/wooden-crate) → `assets/models/tevy/wooden-crate.glb` | `fa5b82e8c4f52dd7436fcc3b900ecfd2ce23df1a2b357c5e7fa6fa0b809df554` | `88280936238c6cfca3443db37d28c24a89f375c2ec043783aa4254143336d425` | 774960 |
| [wooden-jetty](https://tevy.dev/models/wooden-jetty) → `assets/models/tevy/wooden-jetty.glb` | `c29f8df1ad7739fdcfb25a380e8f3e935766560d4a19f234ff9889e51e47e5d8` | `c28780982a6571edc3c1dc77f330f95ccf3355568bb14092ae76adb9baea237e` | 1570220 |
| [wooden-palisade-gate](https://tevy.dev/models/wooden-palisade-gate) → `assets/models/tevy/wooden-palisade-gate.glb` | `525c1f09a798b5432605732667fb09a152b47ba1b6d16b796f269a413e2542e5` | `4f319a618f79476acb92474fce5b1f62ff716cabf4bcd1115bd4289b95b9a57d` | 962748 |
| [wooden-palisade-straight](https://tevy.dev/models/wooden-palisade-straight) → `assets/models/tevy/wooden-palisade-straight.glb` | `db6ca09dbbb95bd2678b3683221d8fbfb450a6843c5f2248dbe2ce01cbd93eb3` | `ca6286867d010ecfce4060ca8649035a88b36516bc02ce8bde72b7214f3a78d1` | 750080 |

本批音效（挥击、命中、格挡、野猪鼻息、脚步、海浪、风声）由 `game/audio/sfx.gd` 在运行时用滤波噪声生成，没有使用第三方录音。

## 地下设施模块 2026-11-26 · tevy CC0 模型

来源、许可和处理方式同上一节。`cold-war-bunker-stair-down` 已导入但当前未使用。

| 模型 | 上游 lod0 SHA-256 | 工程内 GLB SHA-256 | 字节 |
|---|---|---|---:|
| [cold-war-bunker-corridor-straight](https://tevy.dev/models/cold-war-bunker-corridor-straight) → `assets/models/tevy/cold-war-bunker-corridor-straight.glb` | `959f9197d0b7be0205469346da73e885063c847f882ab1b321e2a85f7ed0ce7b` | `8d4921765e6dcc7d4fc9e4b59514f02ba6229ff62a475eb70edbac65280fcbce` | 1507844 |
| [cold-war-bunker-corridor-corner](https://tevy.dev/models/cold-war-bunker-corridor-corner) → `assets/models/tevy/cold-war-bunker-corridor-corner.glb` | `f75fc53594fc5742368032e3a4e6c5bd54a2a5dae55eec3ba079b4621564d384` | `0b3b801a3f091699297c772ec88449a3f800f28c4c01c4e8f4d572467a3b106b` | 1584836 |
| [cold-war-bunker-t-junction](https://tevy.dev/models/cold-war-bunker-t-junction) → `assets/models/tevy/cold-war-bunker-t-junction.glb` | `e5e2817770a1e0ed02bf7fe77331d8e62451fe525a3d0aac1a32c3b7ccc0a0db` | `dcc6d47d67dbc0f27baccad2b5f8c6a3b1a8d836eed929f55a431005518f1766` | 1569732 |
| [cold-war-bunker-control-room](https://tevy.dev/models/cold-war-bunker-control-room) → `assets/models/tevy/cold-war-bunker-control-room.glb` | `7a02a2f2365cea4b781a56f3db7bc4381cb5fe6d8b58bbbaf2815374c0abd47d` | `2c87f250884d66e98adc994efa3a8b03737af401d39d8458ff2f58d8c2db715d` | 2211316 |
| [cold-war-bunker-stair-down](https://tevy.dev/models/cold-war-bunker-stair-down) → `assets/models/tevy/cold-war-bunker-stair-down.glb` | `3b456870885f3712e49ba1e88eb3d77a55e4cfd5aa8ba9c5b1dd5e8e125ee824` | `d4781377db50475c95ea40b45eea5da24f10f7ef8e7fa3a5948f145e1a0d52ef` | 1754204 |
| [storm-lantern](https://tevy.dev/models/storm-lantern) → `assets/models/tevy/storm-lantern.glb` | `eb0f1a76844ef31581f09fa4b17f0ee122a0fa384784f683e4f6c76a254d7bf3` | `b9ebd1e5ad79d02957375a7de745add2ba614faeebb7dfb0570b12200a8ee1ac` | 773024 |

## 外岛航行时的远景树冠

两张 384 × 384 透明贴图由 Godot 从项目已有的 tevy CC0 1.0 模型正交渲染。靠近后显示对应的三维模型。衍生贴图和源模型一同分发。

| 项目贴图 | 源模型 | 字节 | SHA-256 |
|---|---|---:|---|
| `assets/materials/offshore/olive-tree.png` | [tevy olive-tree](https://tevy.dev/models/olive-tree) | 94807 | `56b028b6840a95630717e0674e420670049226d1b8ed20877dcdbaa2b5ab5c62` |
| `assets/materials/offshore/italian-cypress-young.png` | [tevy italian-cypress-young](https://tevy.dev/models/italian-cypress-young) | 38976 | `01dcf91a28173ae4a9459002dab9173f4982118e7db11967731613fa7f48d70a` |

## 群岛热带林地

游戏版在香蕉和海里康的颜色、法线贴图上烘焙了叶脉。下表保留原件校验值，游戏文件的校验值见同目录的 `SOURCES.json`。

下列 tevy 模型采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)，项目模型位于 `assets/models/tropical/`。远景树冠使用同一模型渲染的透明图。

| 模型 | 原件 | SHA-256 |
|---|---|---|
| [banana-plant](https://tevy.dev/models/banana-plant) | [LOD1](https://tevy.dev/models/banana-plant/v1/lod1.glb) | `ee35e1b4795a9023e7d5271d60f121a89d1a6935a45ce4eb2d1da0fec26ab603` |
| [tree-fern](https://tevy.dev/models/tree-fern) | [LOD1](https://tevy.dev/models/tree-fern/v1/lod1.glb) | `2c4870d9aca131b8113946b7a51c43dd42577fda26972a5c72d74260d404b2bb` |
| [mangrove-tree](https://tevy.dev/models/mangrove-tree) | [LOD1](https://tevy.dev/models/mangrove-tree/v1/lod1.glb) | `faf4e713655aedc70fca1f7d935fdf3ed28e58435f5ee7101660dd19b299d7fc` |
| [split-leaf-monstera](https://tevy.dev/models/split-leaf-monstera) | [LOD1](https://tevy.dev/models/split-leaf-monstera/v1/lod1.glb) | `69e45510e3d3fe3263273223f1fdb52a750b78397228b835f68107a5f207d620` |
| [heliconia-clump](https://tevy.dev/models/heliconia-clump) | [LOD1](https://tevy.dev/models/heliconia-clump/v1/lod1.glb) | `fdc0a2b9caf970303648e146bd59cb94da440d390781e7ac715ecfe87b69dc90` |
| [umbrella-acacia](https://tevy.dev/models/umbrella-acacia) | [LOD1](https://tevy.dev/models/umbrella-acacia/v1/lod1.glb) | `9c6516e53563004a7e65607f1af79414f89db362d6b199217d75c74080de4127` |

模型已为 Godot 解压 meshopt 并去量化。上表为下载原件校验值，项目中转换后的 GLB 校验如下。

- `banana-plant.glb`　`0d8c9c2e887119e333b6b230b4036ca5593d79e2acb6e479855c031c4b2f5e40`
- `heliconia-clump.glb`　`537aa2a37fc4197ee676bb5b008de27d17a2f7c52e8ec6c9129f3133c4bbff14`
- `mangrove-tree.glb`　`57a49556bb2c5741307e0d19238366d8fe5347a936d182305caa7d2211350aaa`
- `split-leaf-monstera.glb`　`8b5d7c3ee059b984d4c54a2126df2c9bf51e8784f7d5a79a1b8ab38ad082a013`
- `tree-fern.glb`　`5be29fc49d6715ad087f31c93b212b86e318b38b42a64303fad5b8788f6d140c`
- `umbrella-acacia.glb`　`4dcc9e4fe124fa95632a556771bf4feec23888663ecf8cd8bd28f7f161790c10`

林床使用 [Poly Haven · Leafy Grass](https://polyhaven.com/a/leafy_grass) 的 1K JPG 贴图，采用 [CC0](https://polyhaven.com/license)。

- [albedo.jpg](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/leafy_grass/leafy_grass_diff_1k.jpg)　SHA-256 `cfa40bc9d9417d1852db8753a8d5917f110c40101179f63543c382e39bc05e4a`
- [normal.jpg](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/leafy_grass/leafy_grass_nor_gl_1k.jpg)　SHA-256 `832328216adc0a7e1f70a31d5ee48c9ab7f2152d83816122736cf42ac4b2ebd6`

连续草毯使用 [ambientCG · Grass004](https://ambientcg.com/view?id=Grass004) 的 [1K JPG 原件](https://ambientcg.com/get?file=Grass004_1K-JPG.zip)，[CC0](https://docs.ambientcg.com/license/)。

- `Color.jpg`　SHA-256 `9e1c60da44b34a9738b1256ba827541f097dc583521b1d281e61b5f4b4217bc5`
- `NormalGL.jpg`　SHA-256 `8014a81d896a5c589b60612a769bc39eb1213e48d96f6146f485ea36e9e9610f`

## 松脊雨槽峡与热带海岸

雨槽峡吊桥、雨尺、滤床、分水匣、木水车棚和沿岸椰树的几何均为本项目原创。水车模型位于 `assets/models/tidecliff/rainmill.glb`，轮轴独立，可在 Godot 或 Blender 中查看。用 `tools/build_rainmill.py` 可重建。木料的颜色、法线、粗糙度使用 [Poly Haven · Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks)（CC0），来自 [Tidewater 木作素材](https://github.com/dgreenheck/tidewater/tree/4811ba48d795197de5621985f404e765c0b7c0ef/public/models/props)。原件保存在 `assets/materials/source/weathered_brown_planks/`。

潮线上使用 [Dead Quiver Trunk](https://polyhaven.com/a/dead_quiver_trunk)、[Dead Quiver Branch 01](https://polyhaven.com/a/dead_quiver_branch_01) 和 [Lambis Shell](https://polyhaven.com/a/lambis_shell) 的 CC0 扫描模型与贴图，取自 [Tidewater 海滩素材](https://github.com/dgreenheck/tidewater/tree/4811ba48d795197de5621985f404e765c0b7c0ef/public/models/debris)。游戏取中等细节网格，读取原始 PBR 贴图。海浪、天空与沙面着色器为本项目的 Godot 实现。

| 来源文件 | SHA-256 |
| --- | --- |
| `dead_quiver_branch_01.glb` | `223c1325855bb5428bef0ed94729b38b19f48933512c67a10c62197dd1a6a328` |
| `dead_quiver_branch_01_albedo.jpg` | `2da1b4bdd5ea430d7ad1ba2fb547bf4f18d9def6f711781be89972e004757d2a` |
| `dead_quiver_branch_01_arm.jpg` | `9fc47d37b740a409fea889edc7f2d7bedac3d970a3a506092e18cfca10d2ed82` |
| `dead_quiver_branch_01_normal.jpg` | `1d6603df36d0dd711d73e0ae2f067cd96f63d5e3ab0681d4a85bcb8df2049388` |
| `lambis_shell.glb` | `46228f0775fc1e6bea37595d72c8b3080f8adf68fbb522264c6fbab21df15579` |
| `lambis_shell_albedo.jpg` | `0b9296a51b8a157fff2245fced2a7723db9db4c7ea3e976802e1f9d3f93b7cc8` |
| `lambis_shell_arm.jpg` | `360e5e637404cd8999914ba679d4bcc726b73016b69697631ba7ab33b31b4d2c` |
| `lambis_shell_normal.jpg` | `285344a5bd1ea5710fdd0447be0fb7b86bd2b5a8d67f1c93d01d4201d8f3e369` |
| `s_weathered_brown_planks_a.jpg` | `09c4942b3b03b022be607f04ac05d1b832cbb0b32a1faaffe7624be6b1d44df8` |
| `s_weathered_brown_planks_n.jpg` | `1bcae3fa86c68a4d9ce82bf90e1cf6cbf9af7fe6a1c15aef09fa79c18f9308ff` |
| `s_weathered_brown_planks_r.jpg` | `f562c608e9ea0a9efda3a08c2e3109f496ecd9d2c15f3d9286ba3c0e12e27afa` |
| `rainmill.glb` | `b1dc33e3dd6e58325d2ab62b1f2811df0ea3e78336edb6c8d8072096c84aa258` |
| `dead_quiver_trunk.glb` | `19a89e0b97270d816555cfe39f3c45a8cfd1452e77c41822219f0947b7d96f3c` |
| `dead_quiver_trunk_albedo.jpg` | `53015f7dc3cc9a5ad360439b63c72d90402314201255495684bf6a6499aef7e0` |
| `dead_quiver_trunk_arm.jpg` | `7aa714956b606c2d4a929d4ab76490db4a45f23a1ec24c66f088867ef363f37a` |
| `dead_quiver_trunk_normal.jpg` | `b3d987eba87112005529664455a82809da2325420021d494832dd8ba860eb62c` |

## 初望屿海湾与八岛栈桥

[参考版本](https://github.com/dgreenheck/tidewater/tree/4811ba48d795197de5621985f404e765c0b7c0ef)。地形纹理由该版本的 DetailTextures 原算法生成。沙粒、风纹、三向投影与岩面起伏移植自 Terrain.js 和 TerrainShading.js。代码采用 MIT，版权归 DRG Software Solutions LLC，原许可保存在 assets/materials/source/tidewater/LICENSE.txt。

风化木板的颜色、法线、粗糙度三张 1K 图采用 Tidewater 的原文件。[上游素材清单](https://github.com/dgreenheck/tidewater/blob/4811ba48d795197de5621985f404e765c0b7c0ef/public/models/props/CREDITS.md) · [Poly Haven Weathered Planks（CC0）](https://polyhaven.com/a/weathered_planks)。双浮筒船和栈桥几何由 tools/build_lagoon_models.py 构建。

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `s_weathered_planks_a.jpg` | 166512 | `0517c5c7e79c378bb03bd35e44f3e2216cdd184a085599e7effb1371b7c8845a` |
| `s_weathered_planks_n.jpg` | 206585 | `2205263952e3f58d4d1736afa0b884dc506f223641bbe10ee613d49f830e6cf6` |
| `s_weathered_planks_r.jpg` | 125165 | `404a5ad3a39b45036f405d48859248e5c60cce12ee6c62396cd26a20f4cd6f52` |
| `terrain_detail.png` | 520242 | `8c0095016d4bdc41dd3291d5ace886bbe50f78afb64453f162254c562482baff` |

### 初望屿高清海岸模型

两栋架空渔屋使用项目自建几何。屋顶草束、开扇百叶、补网棚和网绳均有独立的几何轮廓。屋面采用 [Reed Roof 04](https://polyhaven.com/a/reed_roof_04) 的 4096² 颜色、法线和粗糙度图，竹墙采用 [Bamboo Wall 02](https://polyhaven.com/a/bamboo_wall_02) 的 2048² 贴图。自建海杏的叶片与叶脉由模型脚本生成，树皮来自上文已登记的 tevy mangrove-tree。

海岸树使用 [Island Tree 02](https://polyhaven.com/a/island_tree_02)。保留树干、枝条、叶片三套 2048² 材质，合并叶片透明遮罩以支持阴影。远处部分常绿树冠使用这棵树的离线渲染。海湾的陡岸、潮间带岩床和散石分别使用 [Coastal Cliff 02](https://polyhaven.com/a/coastal_cliff_02)、[Coast Rocks 02](https://polyhaven.com/a/coast_rocks_02) 和 [Boulder 01](https://polyhaven.com/a/boulder_01)。陡岸采用 4096² 图集，岩床和散石采用 2048² 图集。模型经 gltfpack 简化，保留扫描纹理坐标、法线和形状。

上述六套 Poly Haven 素材均使用 [CC0](https://polyhaven.com/license)。[原始下载地址、源文件和落盘文件 SHA-256](LAGOON_SCAN_SOURCES.json)。

### 白墙港、盐叶岛与外岛储藏室

白墙港筒瓦雨棚和砌石、盐池木框、盐堆、木耙、草棚及编筐、储藏室挡雨棚、通风百叶及锁轮由 `tools/build_island_worksites.py` 建模。墙石、瓦面、盐粒和风化木使用项目已登记的岩石、抹灰、珊瑚沙及木板纹理。外岛登陆点复用上述海岸树、散石和岩床扫描。

储藏室使用 Tidewater 保存的 1K 镀锌波纹铁皮颜色、法线和粗糙度原图。[上游清单和许可](https://github.com/dgreenheck/tidewater/blob/4811ba48d795197de5621985f404e765c0b7c0ef/public/models/props/CREDITS.md) · [Poly Haven 原素材，CC0](https://polyhaven.com/a/worn_corrugated_iron)

| 文件 | SHA-256 |
|---|---|
| `s_worn_corrugated_iron_a.jpg` | `19c86b80696d51760acc3d4e542401c1c5c66ee7e7f128e4c9454cb0d47578c6` |
| `s_worn_corrugated_iron_n.jpg` | `c4296e5fc64d702243e66367ccbab9b22a408ad46d19fddf39542eaffc4681d2` |
| `s_worn_corrugated_iron_r.jpg` | `baa6ab87bfc3bfb4fea34d415e69ba742d89956a627e8f203afb64f187fa1524` |

## Forest field models

- [Goat](https://sketchfab.com/3d-models/goat-2624ac2ce2364930ba2d5f70eb7aa1ea) by hendrikReyneke, [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/). Adjusted scale and authored a nine-joint grazing and walking rig.
- [Bat | Kelelawar](https://sketchfab.com/3d-models/bat-kelelawar-01a0487f34fd4c6598159d2c55259dca) by denys4624, [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/). Reposed the body for flight, reduced polygons and authored a weighted five-joint flight cycle.
- [Cane Toad](https://sketchfab.com/3d-models/none-12fa30dcf033449e9ded127ab03903f6) by RISD Nature Lab, [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/). Removed the exhibit base and optimized the scan for the forest floor.
- [Scots pine](https://tevy.dev/models/scots-pine) by Tevy, [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/). Decoded geometry and textures for use as a pine-family canopy reference.
- The Tidecliff boar adapts the [Tevy pig](https://tevy.dev/models/pig), CC0 1.0, with a locally painted 2048px coat, skin-weighted bristles and tusks.

## 南岸摆渡船

船体沿用项目原有的 `lagoon_outrigger.glb`。船漆底图由 OpenAI ImageGen 为本项目生成，原图位于 `tools/props/ferry-paint-source.jpg`（SHA-256 `40089774e3a67d320d6da5b072ab7e334abb1294c8ced36267b16836e17671d8`）。三色船漆、凹凸和粗糙度来自同一张底图。棚布、编绳护舷和 UV 由 `tools/props/finish-ferry.py` 生成。

The bamboo, salt-rusted iron, pitted limestone and oxidised copper finishes on the starter hut, outrigger, pier, salt works, bulkhead and rain mill use original Saltwater Days artwork generated with OpenAI ImageGen. The source sheet and the repeat/normal/roughness bake are in `tools/props/worksite-source.jpg` and `tools/props/bake-worksite-maps.py`. The glTF files reference the shared textures in `worksite/`; file hashes are recorded in `SOURCES.json`.

The pier, outrigger, salt works and starter hut share original weathered timber and coir textures. The outrigger also has a woven marine canvas and plaited rope fenders. These images were generated for Saltwater Days with OpenAI ImageGen. The source sheet is `tools/props/dock-source.jpg`; the texture bake, rigging unwrap and material assignments are in `tools/props/finish-dock.py`.
