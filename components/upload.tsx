"use client";
import { useEffect, useRef, useState } from "react";
import { Camera, RotateCw, UploadCloud, Trash2 } from "lucide-react";
import { useApp, request } from "./ui";
export async function readImage(file: File, limit = 1800) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 10000000
  )
    throw Error("Choose a PNG, JPEG or WebP under 10 MB.");
  const image = await createImageBitmap(file).catch(() => null);
  if (
    !image ||
    image.width * image.height > 20000000 ||
    Math.min(image.width, image.height) < 30
  )
    throw Error("Unreadable image. Use a clear image up to 20 megapixels.");
  const canvas = document.createElement("canvas"),
    scale = Math.min(limit / Math.max(image.width, image.height), 1);
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.88);
}
export function Upload({
  review,
  initial,
}: {
  review: (s: string) => void;
  initial?: File;
}) {
  const { t, available } = useApp(),
    [src, set] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [over, drag] = useState(false),
    [crop, trim] = useState([0, 0, 0, 0]),
    file = useRef<HTMLInputElement>(null),
    cam = useRef<HTMLInputElement>(null);
  async function load(f?: File) {
    if (!f) return;
    try {
      set(await readImage(f));
      trim([0, 0, 0, 0]);
      fail("");
    } catch (e) {
      fail((e as Error).message);
    }
  }
  useEffect(() => {
    load(initial);
    const paste = (e: ClipboardEvent) => load(e.clipboardData?.files[0]);
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [initial]);
  async function draw(rotate = false) {
    const im = new Image();
    im.src = src;
    await im.decode();
    const cn = document.createElement("canvas"),
      [a, b, c, d] = crop.map((v) => v / 100),
      w = im.width * (1 - d - b),
      h = im.height * (1 - a - c);
    cn.width = rotate ? h : w;
    cn.height = rotate ? w : h;
    const ctx = cn.getContext("2d")!;
    if (rotate) {
      ctx.translate(h, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.drawImage(im, d * im.width, a * im.height, w, h, 0, 0, w, h);
    return cn.toDataURL("image/jpeg", 0.9);
  }
  async function send() {
    wait(true);
    fail("");
    try {
      const { lines } = await request({
        image: (await draw()).split(",")[1],
        mime: "image/jpeg",
      });
      if (!lines.length)
        throw Error("No readable messages. Try a closer crop.");
      review(
        lines
          .map(
            (l: { role: string; text: string; uncertain: boolean }) =>
              (l.uncertain ? "Unknown" : l.role) +
              ": " +
              (l.uncertain ? "[?] " : "") +
              l.text.replace(/\n/g, " "),
          )
          .join("\n"),
      );
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <input
        hidden
        type="file"
        accept="image/png,image/jpeg,image/webp"
        ref={file}
        onChange={(e) => {
          load(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        hidden
        type="file"
        accept="image/*"
        capture="environment"
        ref={cam}
        onChange={(e) => load(e.target.files?.[0])}
      />
      <button
        className={"drop " + (over ? "selected" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          drag(true);
        }}
        onDragLeave={() => drag(false)}
        onDrop={(e) => {
          e.preventDefault();
          drag(false);
          load(e.dataTransfer.files[0]);
        }}
        onClick={() => file.current?.click()}
      >
        {src ? (
          <img
            style={{ clipPath: "inset(" + crop.join("% ") + "%)" }}
            alt="Screenshot preview • click to replace"
            src={src}
          />
        ) : (
          <>
            <UploadCloud />
            {t("Choose, paste or drop an image", "ምስል ይምረጡ ወይም ይለጥፉ")}
          </>
        )}
      </button>
      <div className="wrap">
        <button className="chip" onClick={() => cam.current?.click()}>
          <Camera />
          {t("Camera", "ካሜራ")}
        </button>
        {src && (
          <>
            <button
              className="chip"
              onClick={async () => {
                set(await draw(true));
                trim([0, 0, 0, 0]);
              }}
            >
              <RotateCw />
              {t("Rotate", "አዙር")}
            </button>
            <button className="chip" onClick={() => set("")}>
              <Trash2 />
              {t("Remove", "አስወግድ")}
            </button>
          </>
        )}
      </div>
      {src && (
        <div className="crop">
          {["Top", "Right", "Bottom", "Left"].map((s, i) => (
            <label key={i}>
              {t("Crop " + s, ["ላይ", "ቀኝ", "ታች", "ግራ"][i] + " ቁረጥ")}
              <input
                type="range"
                max={44}
                value={crop[i]}
                onChange={(e) =>
                  trim(crop.map((v, j) => (j === i ? +e.target.value : v)))
                }
              />
            </label>
          ))}
        </div>
      )}
      <p>
        {t(
          "Crop private details before sending. Text masking does not apply to images. Review the transcript before adding it.",
          "የግል መረጃን ከምስሉ ይቁረጡ። ጽሑፉን ከመጨመርዎ በፊት ይከልሱ።",
        )}
      </p>
      {!available && (
        <>
          <p>
            {t(
              "Image reading needs a Gemini server key. You can still paste the chat as text.",
              "የምስል ትንተና የGemini ቁልፍ ይፈልጋል። ውይይቱን በጽሑፍ ይለጥፉ።",
            )}
          </p>
          <button className="btn" onClick={() => review("")}>
            {t("Paste text instead", "ጽሑፍ ለጥፍ")}
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="danger">
          {error}
        </p>
      )}
      {available && (
        <button className="btn" disabled={!src || busy} onClick={send}>
          {busy
            ? t("Reading…", "በማንበብ ላይ…")
            : t("Send crop to Google Gemini", "ምስሉን ለ Google Gemini ላክ")}
        </button>
      )}
    </>
  );
}
