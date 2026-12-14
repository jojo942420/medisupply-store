"""Build the static search landing pages from the site's existing catalog."""
import json
import re
import unicodedata
from collections import defaultdict
from html import escape, unescape
from pathlib import Path
from urllib.parse import quote, urlsplit
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DOMAIN = (ROOT / "CNAME").read_text().strip()
ORIGIN = f"https://{DOMAIN}"
PHARMACY = DOMAIN == "dek450pharm.com"
BRAND = "Dek450 Pharmacy Limited" if PHARMACY else "PK Green Supply Venture"
CATEGORIES = {"beauty": "Skin & body care", "probiotics": "Probiotics",
              "wellness": "Women’s & men’s wellness", "vitamins": "Vitamins",
              "supplements": "Other supplements", "oral-care": "Oral care",
              "home-fragrance": "Home fragrance"}

def slug(name):
    plain = unicodedata.normalize("NFKD", name.lower())
    plain = "".join(c for c in plain if not unicodedata.combining(c) and c not in "’'")
    return re.sub("[^a-z0-9]+", "-", plain).strip("-")

def local_image(image):
    return image if image.startswith("assets/") and (ROOT / image).is_file() else ""

def pharmacy_products(home):
    cards = re.findall(r'<article class="product-tile"([^>]*)>(.*?)</article>', home, re.S)
    for attrs, html in cards:
        name = unescape(re.search(r'<h3>(.*?)</h3>', html).group(1))
        image = re.search(r'<img src="([^"]+)" alt="([^"]+)"', html)
        description = unescape(re.search(r'<p>(.*?)</p>', html).group(1))
        category = re.search(r'data-category="([^"]+)"', attrs).group(1)
        explicit_id = re.search(r'id="product-([^"]+)"', attrs)
        label = re.search(r'href="(assets/products/[^"]+)"', html)
        yield {"id": explicit_id.group(1) if explicit_id else slug(name), "name": name,
               "description": description, "category": CATEGORIES[category],
               "image": local_image(image.group(1)), "alt": unescape(image.group(2)),
               "label": local_image(label.group(1)) if label else ""}

def js_literal(file, name, start, end):
    content = (ROOT / file).read_text()
    return json.loads(re.search(rf"const {name} = (\{start}.*?\{end});", content, re.S).group(1))

def supplies_products():
    photos = js_literal("product-media.js", "productPhotoCopies", "{", "}")
    legacy = "https://jojo942420.github.io/medisupply-store/"
    for item in js_literal("catalog.js", "products", "[", "]"):
        image = next(
            (local for photo in item["photos"]
             if (local := local_image(photos.get(photo["src"], photo["src"].removeprefix(legacy))))),
            ""
        )
        yield {**item, "image": image, "alt": item["name"]}

def document(path, title, description, body, image=""):
    canonical = f"{ORIGIN}/{path}"
    brand = escape(BRAND)
    image = image or "assets/brand/laboratory-hero.webp"
    social_image = f'\n  <meta property="og:image" content="{ORIGIN}/{escape(image)}">'
    stylesheet = "../product-pages.css" if PHARMACY else "../product-pages.css?v=separate-plus-1"
    brand_class = "" if PHARMACY else ' class="product-brand"'
    return f'''<!doctype html>
<html lang="en-GH">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{escape(title)}</title>
  <meta name="description" content="{escape(description)}">
  <link rel="canonical" href="{canonical}">
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/brand/pk-green-logo.png">
  <meta name="robots" content="max-image-preview:large">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="{brand}">
  <meta property="og:title" content="{escape(title)}">
  <meta property="og:description" content="{escape(description)}">
  <meta property="og:url" content="{canonical}">{social_image}
  <meta name="twitter:card" content="summary_large_image">
  <link rel="stylesheet" href="{stylesheet}">
</head>
<body>
  <header><nav class="wrap" aria-label="Main navigation">
    <a href="../"{brand_class}>{brand}</a>
    <a href="index.html">All products</a>
  </nav></header>
  <main class="wrap">
{body}
  </main>
</body>
</html>
'''

def product_page(item):
    name = escape(item["name"])
    category = escape(item["category"])
    description = escape(item["description"])
    image = item["image"]
    photo = (
        f'<figure><img src="../{escape(image)}" alt="{escape(item["alt"])}" fetchpriority="high"></figure>'
        if image else ""
    )
    details = ""
    request_feedback = ""
    if PHARMACY:
        local = "Klagon, Tema and Tamale"
        action = '<a class="action" href="tel:+233502113175">Call to check availability</a>'
        action += ' <a href="../pharmacy-locations.html">Find a pharmacy branch</a>'
        if item["label"]:
            details = f'<p><a href="../{escape(item["label"])}">View the product label</a></p>'
        note = "Call the pharmacy to confirm stock and ask about suitability."
    else:
        local = "Ghana"
        ref = " · ".join(v for v in (item["brand"], item["model"]) if v and not v.endswith("to confirm"))
        message = f"Hello PK Green Supply Venture. Please confirm pricing and availability for {item['name']}"
        message += f" ({ref})." if ref else "."
        action = (f'<button class="action" type="button" data-add-request="{escape(item["id"])}" hidden>'
                  '<span class="add-icon" aria-hidden="true"></span><span>Add Request</span></button>')
        action += f' <a class="action secondary" href="https://wa.me/233533805134?text={quote(message)}">Quote on WhatsApp</a>'
        action += ' <a href="tel:+233502113175">Call sales</a>'
        request_feedback = (
            '\n        <div class="product-feedback"><p id="requestStatus" role="status"></p>'
            '<a class="request-link" href="../checkout.html" id="reviewRequest" hidden>Review request</a></div>\n'
            '        <script defer src="../catalog.js?v=quote-only-1"></script>\n'
            '        <script defer src="../basket.js?v=store-polish-1"></script>\n'
            '        <script defer src="../store-service.js?v=1"></script>\n'
            '        <script defer src="../product-request.js?v=1"></script>'
        )
        if ref:
            details += f'<p><strong>Brand and model:</strong> {escape(ref)}</p>'
        if item["specification"]:
            details += f'<h2>Specifications</h2><p>{escape(item["specification"])}</p>'
        source = item.get("specificationSource", "")
        if urlsplit(source).scheme == "https":
            details += f'<p><a href="{escape(source)}">Product specifications source</a></p>'
        note = "Contact sales to confirm current stock, pricing and pickup arrangements in Tema."
    body = f'''    <p class="back"><a href="index.html">All products</a> / {category}</p>
    <article class="product">
      <div>
        <h1>{name}</h1>
        <p>{description}</p>
        {details}
        <p>{note}</p>
        <div class="actions">{action}</div>{request_feedback}
      </div>
      {photo}
    </article>'''
    title = f"{item['name']} in {local} | {BRAND}"
    return document(f"products/{item['id']}.html", title, item["description"], body, image)

def directory(products):
    groups = defaultdict(list)
    for item in products:
        groups[item["category"]].append(item)
    sections = []
    for category, items in sorted(groups.items()):
        links = "\n".join(
            f'          <li><a href="{item["id"]}.html">{escape(item["name"])}</a></li>'
            for item in sorted(items, key=lambda item: item["name"].casefold())
        )
        sections.append(f'      <section><h2>{escape(category)}</h2><ul>\n{links}\n      </ul></section>')
    body = f"    <h1>Product catalogue</h1>\n    <div class=\"groups\">\n" + "\n".join(sections) + "\n    </div>"
    description = f"Browse products from {BRAND} and find details, availability enquiries and contact information."
    return document("products/index.html", f"Product Catalogue | {BRAND}", description, body)

def sitemap(product_ids):
    file = ROOT / "sitemap.xml"
    parsed = ET.parse(file)
    previous = [part.text for part in parsed.findall(".//{*}loc")
                if part.text and not part.text.startswith(f"{ORIGIN}/products/")]
    urls = previous + [f"{ORIGIN}/products/index.html"] + [
        f"{ORIGIN}/products/{item}.html" for item in product_ids
    ]
    lines = "\n".join(f"  <url><loc>{escape(url)}</loc></url>" for url in urls)
    file.write_text('<?xml version="1.0" encoding="UTF-8"?>\n'
                    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                    f"{lines}\n</urlset>\n")

def main():
    home = (ROOT / "index.html").read_text()
    products = list(pharmacy_products(home) if PHARMACY else supplies_products())
    ids = [item["id"] for item in products]
    if (not ids or len(ids) != len(set(ids)) or "index" in ids
            or any(not re.fullmatch("[a-z0-9]+(?:-[a-z0-9]+)*", x) for x in ids)):
        raise ValueError("The catalogue must use unique URL-safe product IDs.")
    pages = ROOT / "products"
    pages.mkdir(exist_ok=True)
    for item in products:
        (pages / f"{item['id']}.html").write_text(product_page(item))
    (pages / "index.html").write_text(directory(products))
    sitemap(ids)
    print(f"{DOMAIN}: generated {len(products)} product pages")

if __name__ == "__main__":
    main()
