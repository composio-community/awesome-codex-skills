"""Local, bounded rasterization for the document CLI. No network or model calls."""
import hashlib
import io
import json
import math
import re
import sys
import warnings
from pathlib import Path

try:
    import pypdfium2 as pdf
    from PIL import Image, ImageOps
except ImportError:
    print(json.dumps({"error": "Install the optional document dependencies from requirements.txt."}))
    sys.exit(0)

Image.MAX_IMAGE_PIXELS = 45_000_000
warnings.simplefilter("error", Image.DecompressionBombWarning)
MAX_BYTES = 50 * 1024 * 1024
MAX_PAGES = 12
MAX_VIEWS = 20
MAX_TEXT = 60000
MAX_PNG = 6 * 1024 * 1024


class InputError(Exception):
    pass


def require(ok, reason):
    if not ok:
        raise InputError(reason)


def page_list(spec, n):
    if not spec:
        require(n <= MAX_PAGES, "Long document. Use --pages to select up to 12 pages.")
        return list(range(1, n + 1))
    numbers = []
    for group in spec.split(","):
        require(re.fullmatch(r"[1-9]\d{0,5}(-[1-9]\d{0,5})?", group), "Invalid page range.")
        ends = list(map(int, group.split("-")))
        a, b = ends[0], ends[-1]
        require(a <= b <= n and b-a < MAX_PAGES, "Page selection out of range or too large.")
        for i in range(a, b+1):
            require(i not in numbers, "Repeated page number.")
            numbers.append(i)
        require(len(numbers) <= MAX_PAGES, "Select up to 12 pages.")
    return numbers


def encode(image):
    result = io.BytesIO()
    if image.mode in ("RGBA", "LA") or "transparency" in image.info:
        rgba = image.convert("RGBA")
        image = Image.new("RGB", rgba.size, "white")
        image.paste(rgba, mask=rgba.getchannel("A"))
    image = image.convert("RGB")
    image.info.clear()
    image.save(result, format="PNG", compress_level=5)
    return result.getvalue()


def prepare(config):
    folder = Path(config["folder"])
    pages, views, sources = [], [], []
    used = set()
    text_total = png_total = 0

    def add_page(source, number, text, size=None, render=None):
        nonlocal text_total, png_total
        pid = source["id"] + "P" + str(number)
        require(len(pages) < MAX_PAGES, "Select at most 12 pages in total.")
        text = text.replace("\r\n", "\n").replace("\x00", "").strip()
        text_total += len(text)
        require(text_total <= MAX_TEXT, "Text exceeds 60,000 characters. Select fewer pages.")
        page = {"id": pid, "file": source["id"], "page": number, "text": text,
                "visualOnly": not bool(text), "size": size, "views": []}
        pages.append(page)
        if render is None:
            require(text, "Empty text document.")
            return
        w, h = size
        require(1 <= min(w,h) and max(w,h) <= 100000 and max(w,h)/min(w,h) < 100,
                "Unsupported page dimensions.")
        regions = [("", [0, 0, 100, 100])]
        if config["tiles"]:
            for i,(x,y) in enumerate(((0,0),(46,0),(0,46),(46,46)), 1):
                regions.append(("T"+str(i), [x,y,54,54]))
        for i,box in enumerate(config["focus"].get(pid,[]),1):
            regions.append(("F"+str(i),box))
            used.add(pid)
        for suffix, box in regions:
            require(len(views)<MAX_VIEWS, "Over 20 views. Reduce pages, tiles or focus areas.")
            vid = pid + suffix
            x,y,bw,bh = box
            require(min(x,y)>=0 and min(bw,bh)>=1 and x+bw<=100 and y+bh<=100,
                    "Invalid focus area. Use x,y,width,height in percentages.")
            image = render(w,h,box)
            data = encode(image)
            png_total += len(data)
            require(png_total <= MAX_PNG, "PNG payload exceeds 6 MiB. Select fewer or simpler pages.")
            (folder / (vid+".png")).write_bytes(data)
            views.append({"id":vid, "parent":pid, "rect":box, "width":image.width, "height":image.height,
                          "sha256":hashlib.sha256(data).hexdigest(), "bytes":len(data)})
            page["views"].append(vid)

    for idx, name in enumerate(config["paths"],1):
        path = Path(name)
        require(path.is_file() and not path.is_symlink(), "Use a regular local file.")
        require(0 < path.stat().st_size <= MAX_BYTES, "Each input must be nonempty and at most 50 MiB.")
        ext = path.suffix.lower()
        require(ext in (".txt",".md",".csv",".pdf",".png",".jpg",".jpeg",".webp"),
                "Use PDF, PNG, JPEG, WebP, TXT, Markdown or CSV. Export CAD sheets to PDF.")
        raw = path.read_bytes()
        source = {"id":"D"+str(idx), "name":path.name, "sha256":hashlib.sha256(raw).hexdigest()}
        require(not any(s["sha256"] == source["sha256"] for s in sources), "Repeated file content.")
        sources.append(source)
        spec = config["selection"].get(str(idx))
        if ext == ".pdf":
            doc = pdf.PdfDocument(raw)
            try:
                source["total"] = len(doc)
                require(len(doc) > 0,"Empty PDF.")
                selected = page_list(spec, len(doc))
                for n in selected:
                    page = doc[n-1]
                    try:
                        tp=page.get_textpage()
                        require(tp.count_chars() <= MAX_TEXT, "Page text is too long.")
                        text=tp.get_text_bounded()
                        tp.close()

                        def render_pdf(w,h,box):
                            x,y,bw,bh=box
                            scale=min(12, 1472/max(w*bw/100,h*bh/100))
                            crop=(w*x/100, h*(100-y-bh)/100, w*(100-x-bw)/100, h*y/100)
                            bmp=page.render(scale=scale,crop=crop,draw_annots=True)
                            try:
                                return bmp.to_pil().copy()
                            finally:
                                bmp.close()

                        add_page(source,n,text,page.get_size(),render_pdf)
                    finally:
                        page.close()
            finally:
                doc.close()
        else:
            source["total"] = 1
            page_list(spec,1)
            if ext in (".txt",".md",".csv"):
                require(len(raw)<=4*MAX_TEXT and b"\0" not in raw,"Invalid or oversized UTF-8 text.")
                add_page(source,1,raw.decode("utf-8-sig"))
            else:
                im=Image.open(io.BytesIO(raw),formats=["PNG","JPEG","WEBP"])
                require(getattr(im,"n_frames",1)==1, "Export one frame per image.")
                im=ImageOps.exif_transpose(im)

                def render_image(w,h,box):
                    x,y,bw,bh = box
                    frame=im.crop((int(x*w/100),int(y*h/100),math.ceil((x+bw)*w/100),math.ceil((y+bh)*h/100)))
                    frame.thumbnail((1472,1472), Image.Resampling.LANCZOS)
                    return frame

                add_page(source,1,"",im.size,render_image)
    require(used==set(config["focus"]), "Focus must reference a selected visual page.")
    return {"sources":sources,"pages":pages,"views":views,"bytes":png_total,
            "renderer":str(pdf.PYPDFIUM_INFO)}


if __name__ == "__main__":
    try:
        result = prepare(json.loads(sys.stdin.buffer.read().decode("utf-8")))
    except InputError as exc:
        result = {"error":str(exc)}
    except Exception:
        result = {"error":"Cannot decode document. Check for a damaged, encrypted or unsupported input."}
    print(json.dumps(result,ensure_ascii=True,allow_nan=False))
