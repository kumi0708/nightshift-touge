# NIGHTSHIFT 宵峠

[ブラウザでプレイ](https://kumi0708.github.io/nightshift-touge/)

夕暮れの峠を下る Three.js 製のドリフトゲーム。全長 2.4 km のコースで、カーブの内側に向かって車を滑らせると得点が入ります。

![宵峠の左カーブをドリフトで走る車](gameplay.png)

| 操作 | キー |
| --- | --- |
| 加速・減速 | ↑ ↓ または W S |
| ステアリング | ← → または A D |
| ドリフト | Space |
| リトライ | R |

スマートフォンでは画面下のタッチボタンを使えます。

## 開発

Node.js 24 で動作確認しています。

```sh
npm ci
npm run dev
```

本番ビルドは `npm run build` で dist に出力されます。main への push で GitHub Pages にデプロイします。

## 素材

路面と斜面には Poly Haven の [Asphalt 02](https://polyhaven.com/a/asphalt_02) と [Rock Wall 08](https://polyhaven.com/a/rock_wall_08) を使用しています。背景、杉、車体のテクスチャには生成画像を使っています。
