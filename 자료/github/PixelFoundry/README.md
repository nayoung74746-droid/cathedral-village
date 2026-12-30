# PixelFoundry

420 original pixel-art assets for RPGs, with editable artwork, 797 animation clips, 6,356 animation frames, and 16 playable example maps. The English/Korean gallery lets you inspect the actual PNGs at native scale and download individual assets.

[Open the gallery](https://sar1241.github.io/PixelFoundry/) · [Source repository](https://github.com/sar1241/PixelFoundry) · [Version 1.0.0](https://github.com/sar1241/PixelFoundry/releases/tag/v1.0.0)

| Download | Start here after extraction |
| --- | --- |
| [Complete ZIP](https://github.com/sar1241/PixelFoundry/releases/download/v1.0.0/PixelFoundry-Complete.zip) | Open `PixelFoundry/index.html` for the offline gallery, or import `PixelFoundry/project.godot` in Godot 4. |
| [Portable ZIP](https://github.com/sar1241/PixelFoundry/releases/download/v1.0.0/PixelFoundry-Portable.zip) | Open `examples/web/index.html` locally, or read `metadata/game-assets.json` to use the native PNGs in your engine. |
| [SHA-256 checksums](https://github.com/sar1241/PixelFoundry/releases/download/v1.0.0/SHA256SUMS.txt) | Compare the digest of the downloaded ZIP with its entry. |

The portable pack includes JSON Hash atlases, individual frames, per-frame timing in milliseconds, eight-direction sheets where supported, Tiled maps, and examples for Unity and GameMaker. Coordinates and pivots use pixels measured from the top-left. Use nearest-neighbour filtering for crisp pixels. In the complete source tree, `python -B tools/pack.py` rebuilds the packages using Pillow and NumPy.

This project uses AI-generated artwork. Codex processed the images and assembled the animation frames with scripts. Artwork and asset data are dedicated under CC0 1.0. Software and documentation use the MIT License. This applies to the files carried in individual download packs as well. [License scope](LICENSE) · [CC0 1.0](LICENSES/CC0-1.0.txt) · [MIT](LICENSES/MIT.txt)

## 한국어

RPG용 픽셀 아트 420종과 편집 원본, 애니메이션 797개·6,356프레임, 플레이 가능한 지도 16개를 제공합니다. 위 갤러리에서 실제 PNG를 확대해 보거나 개별 소재를 받을 수 있습니다.

전체 ZIP은 압축을 푼 뒤 `PixelFoundry/index.html`을 열면 오프라인에서도 작동합니다. Godot 4에서는 `PixelFoundry/project.godot`을 불러옵니다. 범용 ZIP에서는 `examples/web/index.html`로 동작을 미리 보고, `metadata/game-assets.json`에서 그림과 프레임 순서·시간을 확인할 수 있습니다. Tiled 예제 지도는 `examples/tiled/`에 있습니다.

이 프로젝트에는 AI로 생성한 원화가 포함되어 있습니다. 이미지 후처리와 애니메이션 프레임 구성은 Codex가 스크립트로 수행했습니다. 그림과 에셋 데이터는 CC0 1.0이며 코드와 문서는 MIT입니다. 예제 프로젝트나 개별 에셋에 해당하는 범위는 위 라이선스 문서에서 확인할 수 있습니다.
