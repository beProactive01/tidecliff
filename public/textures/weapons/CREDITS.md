# Field equipment materials

Each strip contains five 512 × 512 repeating tiles. From top to bottom they are oiled timber, flint, coir cord, chipped enamel over iron, and rubber. The timber grain runs along V. The cord makes three plies around U and two turns along V.

`finish-color.webp` contains sRGB base colour. `finish-surface.png` stores OpenGL tangent-space normals in RGB and linear roughness in alpha. Split the tiles before generating mipmaps and decode the surface data without colour conversion or alpha premultiplication.

| Runtime file | SHA-256 |
| --- | --- |
| [finish-color.webp](finish-color.webp) | `b2c1d87a3031af4c58e3363720450a40e68a116bfd36d1f0a6052e5888cee17f` |
| [finish-surface.png](finish-surface.png) | `4d9be9f12fa7182637d344910f6876b221d4ae896fe1927a96496b89c6fdcffe` |

## Sources

The source images are original Saltwater Days artwork generated with OpenAI ImageGen. The following inputs are already in the repository.

| Source | Adaptation | SHA-256 |
| --- | --- | --- |
| [Dock timber](../../models/tidecliff/dock/timber-color.jpg) | Rotated the existing grain along V and regraded it to warm grip wood. | `a9c6ab08ed8c994394b4b60cd3eb735957fe117cfa6c7522a8a5391435c4481c` |
| [Dock coir](../../models/tidecliff/dock/rope-color.jpg) | Combined the original coir fibres with three-ply helical relief. | `ed6a088bf1dac517e3a836c7de47e5d13aa1d485f238eaaa27094b6b42570963` |
| [Ferry paint](../../../tools/props/ferry-paint-source.jpg) | Extracted the wear mask and coloured the remaining paint marine green. | `40089774e3a67d320d6da5b072ab7e334abb1294c8ced36267b16836e17671d8` |
| [Workshop iron](../../models/tidecliff/worksite/iron-color.jpg) | Used the pitted iron under the paint chips. | `3a5ed9f8497c4e7bf2589498ca29cf83b5b6339ae470aff02adb3a16e06300cf` |
| [Flint and rubber source sheet](../../../tools/props/weapon-material-source.webp) | Generated a cross-polarized-style mineral and elastomer study, then quilted each half and baked its relief and roughness. | `820b0e52ac97d38e1758551e6cb97966ea4ecb1aa18fe1689bb4d489ecacdf7c` |

Regenerate with `uv run --with numpy --with pillow --with scipy python tools/props/bake-weapon-finishes.py` from the repository root. [Bake script](../../../tools/props/bake-weapon-finishes.py)
