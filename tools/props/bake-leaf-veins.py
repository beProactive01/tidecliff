"""Bake lamina veins into the two tevy leaf atlases after KTX conversion. Requires Pillow and NumPy."""
import hashlib
import io
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image

MODELS = Path(__file__).resolve().parents[2] / "public/models/tidecliff"
BAKE = "lamina-veins-v1"


def vein_fields(width, height, banana):
    y, x = np.mgrid[:height, :width].astype(np.float32)
    u, v = (x + .5) / width, (y + .5) / height
    tile = np.floor(4 * u)
    across = 2 * (4 * u - tile) - 1
    side = np.abs(across)
    # Each blade has a vertical midrib in its quarter of the atlas. The last
    # column holds stems / flowers, plus a dried blade below the banana stem.
    blade = (tile < 3) | (banana & (v > .255))
    density = (29 if banana else 22) + tile * .6
    sweep = (.075 if banana else .12) * side + .035 * side**2
    course = density * (v + sweep) + .14 * np.sin(10 * v + tile) + .17 * across
    distance = (course + .5) % 1 - .5
    vein = np.exp(-.5 * (distance / (.055 + .025 * (1 - side)))**2)
    groove = np.exp(-.5 * ((distance - .12) / .085)**2)
    small = (3 * course + .14 * np.sin(8 * side + 4 * v) + .5) % 1 - .5
    fine = np.exp(-.5 * (small / .085)**2)
    mask = blade * np.clip((side - .025) / .075, 0, 1) * np.clip((1 - side) / .08, 0, 1)
    pigment = mask * (.19 * vein - .095 * groove + .065 * fine - .022)
    relief = mask * (.0007 * vein - .00028 * groove + .00013 * fine)
    return pigment, relief


def png(arr):
    stream = io.BytesIO()
    Image.fromarray(arr).save(stream, format="PNG", optimize=True)
    return stream.getvalue()


def bake(path):
    source = path.read_bytes()
    size = struct.unpack_from("<I", source, 12)[0]
    doc = json.loads(source[20:20 + size])
    if doc["asset"].get("extras", {}).get("leafMaterialBake") == BAKE:
        return source
    binary = source[28 + size:]
    views = doc["bufferViews"]
    parts = [binary[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]] for v in views]
    material = doc["materials"][0]

    def image_view(info):
        return doc["images"][doc["textures"][info["index"]]["source"]]["bufferView"]

    color_id = image_view(material["pbrMetallicRoughness"]["baseColorTexture"])
    normal_id = image_view(material["normalTexture"])
    color = np.array(Image.open(io.BytesIO(parts[color_id])).convert("RGBA"))
    height, width = color.shape[:2]
    pigment, relief = vein_fields(width, height, path.stem == "banana-plant")
    color[:, :, :3] = np.clip(np.rint(color[:, :, :3] * (1 + pigment[:, :, None])), 0, 255)
    parts[color_id] = png(color)

    normal = np.array(Image.open(io.BytesIO(parts[normal_id])).convert("RGB"))
    nh, nw = normal.shape[:2]
    n = normal.astype(np.float32) / 127.5 - 1
    filtered = np.asarray(Image.fromarray(relief.astype(np.float32)).resize((nw, nh), Image.Resampling.BOX))
    dv, du = np.gradient(filtered)
    n[:, :, 0] -= du * nw
    n[:, :, 1] += dv * nh
    n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-6)
    modified = (du != 0) | (dv != 0)
    normal[modified] = np.uint8(np.clip(np.rint(n[modified] * 127.5 + 127.5), 0, 255))
    parts[normal_id] = png(normal)

    blob = bytearray()
    for view, part in zip(views, parts):
        blob.extend(bytes(-len(blob) % 4))
        view.update(byteOffset=len(blob), byteLength=len(part))
        blob.extend(part)
    doc["buffers"][0]["byteLength"] = len(blob)
    blob.extend(bytes(-len(blob) % 4))
    doc["asset"].setdefault("extras", {})["leafMaterialBake"] = BAKE
    chunk = json.dumps(doc, separators=(",", ":")).encode()
    chunk += b" " * (-len(chunk) % 4)
    return struct.pack("<4sIIII", b"glTF", 2, 28 + len(chunk) + len(blob), len(chunk), 0x4E4F534A) + chunk + struct.pack("<II", len(blob), 0x004E4942) + blob


if __name__ == "__main__":
    manifest = MODELS / "SOURCES.json"
    records = json.loads(manifest.read_text())
    for species in ("banana-plant", "heliconia-clump"):
        path = MODELS / (species + ".glb")
        result = bake(path)
        path.write_bytes(result)
        records["files"][path.name] = hashlib.sha256(result).hexdigest()
    manifest.write_text(json.dumps(records, indent=2, ensure_ascii=False) + "\n")
