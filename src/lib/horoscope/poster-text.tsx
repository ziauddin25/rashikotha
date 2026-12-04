import { join } from "node:path";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import type { ReactNode } from "react";

GlobalFonts.registerFromPath(
  join(process.cwd(), "public", "fonts", "HindSiliguri-Regular.ttf"),
  "Hind Siliguri",
);

export type PosterTextOptions = {
  fontSize: number;
  color: string;
  maxWidth: number;
  align?: "left" | "center" | "right";
  fontWeight?: 400 | 500 | 600 | 700;
  lineHeight?: number;
};

/* eslint-disable @next/next/no-img-element */
export function posterText(
  text: string,
  options: PosterTextOptions,
): ReactNode {
  if (!/\p{Script=Bengali}/u.test(text)) return text;

  const width = Math.max(1, Math.floor(options.maxWidth));
  const paddingX = Math.ceil(options.fontSize * 0.4);
  const paddingY = Math.ceil(options.fontSize * 0.3);
  const textWidth = Math.max(1, width - paddingX * 2);
  const font = `${options.fontWeight ?? 400} ${options.fontSize}px "Hind Siliguri"`;
  const measureCanvas = createCanvas(textWidth, 1);
  const measureContext = measureCanvas.getContext("2d");
  measureContext.font = font;

  const lines: string[] = [];
  for (const paragraph of text.split(/\r?\n/u)) {
    let line = "";
    for (const word of paragraph.split(/\s+/u).filter(Boolean)) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && measureContext.measureText(candidate).width > textWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
  }

  const lineHeight = options.fontSize * (options.lineHeight ?? 1.35);
  const height = Math.max(
    1,
    Math.ceil(lines.length * lineHeight + paddingY * 2),
  );
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d");
  context.font = font;
  context.fillStyle = options.color;
  context.textAlign = options.align ?? "left";
  context.textBaseline = "top";

  const x =
    options.align === "right"
      ? width - paddingX
      : options.align === "center"
        ? width / 2
        : paddingX;
  lines.forEach((value, index) => {
    context.fillText(value, x, paddingY + index * lineHeight);
  });

  return (
    <img
      src={`data:image/png;base64,${canvas.toBuffer("image/png").toString("base64")}`}
      width={width}
      height={height}
      alt=""
      style={{ display: "block", width, height, flexShrink: 0 }}
    />
  );
}
/* eslint-enable @next/next/no-img-element */
