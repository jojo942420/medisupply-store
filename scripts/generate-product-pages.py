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
    content = (ROOT / file).read_text(encoding="utf-8")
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

def document(path, title, description, body, image="", product_id=""):
    canonical = f"{ORIGIN}/{path}"
    brand = escape(BRAND)
    image = image or "assets/brand/laboratory-hero.webp"
    social_image = f'\n  <meta property="og:image" content="{ORIGIN}/{escape(image)}">'
    attrs = ""
    scripts = ""
    if PHARMACY:
        design = ""
        header = f'<header><nav class="wrap" aria-label="Main navigation"><a href="../">{brand}</a><a href="index.html">All products</a></nav></header>'
        footer = ""
    else:
        attrs = f' data-product-id="{escape(product_id)}"' if product_id else ""
        design = """<link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400..700&amp;display=swap">
  <link rel="stylesheet" href="../refresh.css?v=1">"""
        header = """<a class="skip" href="#main">Skip to content</a>
  <header class="masthead"><div class="nav wrap">
    <a class="brand" href="../" aria-label="PK Green Supply Venture home">
      <img src="../assets/brand/pk-green-logo.png" width="42" height="42" alt="">
      <span class="wordmark">PK GREEN <span>SUPPLY VENTURE</span></span>
    </a>
    <nav class="navlinks" aria-label="Main navigation">
      <a href="../#catalog">Shop</a><a href="../#pickup">Pickup</a><a href="../#contact">Contact</a>
    </nav>
    <div class="navright"><a class="cart-trigger" href="../checkout.html" id="detailCart">
      <img src="../assets/brand/checkout-shopping-cart-small.webp" width="25" height="25" alt=""> Basket
      <span class="cart-count" id="detailCartCount" hidden></span>
    </a></div>
  </div></header>"""
        footer = """<footer class="site-footer"><div class="foot wrap">
    <span>PK Green Supply Venture</span><nav aria-label="Store information">
      <a href="../#pickup">Pickup location</a><a href="../request-a-quote.html">Request a quote</a>
    </nav>
  </div></footer>"""
        scripts = """<script src="../catalog.js?v=quote-only-1"></script>
  <script src="../product-media.js?v=1"></script>
  <script src="../basket.js?v=2"></script>
  <script src="../store-service.js?v=1"></script>
  <script src="../product-detail.js?v=1"></script>"""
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
  {design}
  <link rel="stylesheet" href="../product-pages.css?v=2">
</head>
<body{attrs}>
  {header}
  <main class="wrap details-main" id="main">
{body}
  </main>
  {footer}
  {scripts}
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
        action = f'<a href="https://wa.me/233533805134?text={quote(message)}">Ask sales on WhatsApp</a>'
        if item["specification"]:
            details += f'<h2>Specifications</h2><p>{escape(item["specification"])}</p>'
        source = item.get("specificationSource", "")
        if urlsplit(source).scheme == "https":
            details += f'<p><a href="{escape(source)}">Product specifications source</a></p>'
        picture = (
            f'<img id="detailPhoto" src="../{escape(image)}" alt="{name}" fetchpriority="high">'
            if image else f'<img id="detailPhoto" alt="{name}" hidden>'
        )
        unavailable = ' hidden' if image else ''
        status = "Unavailable to request" if item.get("stock") is False else "Confirm availability"
        maker = f'<p class="detail-reference">{escape(ref)}</p>' if ref else ""
        body = f'''    <nav class="back" aria-label="Breadcrumb">
      <a href="../#catalog">Shop</a><span aria-hidden="true">/</span>
      <a href="../?category={quote(item["category"])}#catalog">{category}</a>
    </nav>
    <article class="product">
      <figure class="detail-figure">
        <div class="detail-image">{picture}<span id="detailPhotoError"{unavailable}>Photo unavailable</span></div>
        <figcaption id="detailPhotoCaption" hidden></figcaption>
        <div class="detail-thumbs" id="detailPhotos" aria-label="Product photos" role="group" hidden></div>
      </figure>
      <div class="detail-summary">
        <p class="detail-category">{category}</p>
        <h1>{name}</h1>
        {maker}
        <p>{description}</p>
        <div class="detail-purchase">
          <p class="detail-price" id="detailPrice">Price on request</p>
          <p class="detail-stock" id="detailStock">{status}</p>
          <div class="detail-buy" id="detailBuy" hidden>
            <label for="detailQuantity">Quantity</label>
            <input id="detailQuantity" type="number" inputmode="numeric" min="1" max="999" step="1" value="1" required>
            <button class="shop-button" id="detailAdd" type="button">Add to basket</button>
          </div>
          <p class="detail-notice" id="detailNotice" role="status"></p>
          <p class="detail-note">Sales confirms pricing and availability before payment.</p>
          <div class="detail-links">{action}<a href="../#pickup">Pickup in Klagon, Tema</a></div>
        </div>
      </div>
      {f'<section class="detail-specs">{details}</section>' if details else ""}
    </article>'''
        title = f"{item['name']} in {local} | {BRAND}"
        return document(f"products/{item['id']}.html", title, item["description"], body, image, item["id"])
    body = f'''    <p class="back"><a href="index.html">All products</a> / {category}</p>
    <article class="product">
      <div>
        <h1>{name}</h1>
        <p>{description}</p>
        {details}
        <p>{note}</p>
        <div class="actions">{action}</div>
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
    shop_link = '' if PHARMACY else '<p><a href="../#catalog">Search and filter the store catalog</a></p>'
    body = f"    <h1>Product directory</h1>\n    {shop_link}\n    <div class=\"groups\">\n" + "\n".join(sections) + "\n    </div>"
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
                    f"{lines}\n</urlset>\n", encoding="utf-8")

def main():
    home = (ROOT / "index.html").read_text(encoding="utf-8")
    products = list(pharmacy_products(home) if PHARMACY else supplies_products())
    ids = [item["id"] for item in products]
    if (not ids or len(ids) != len(set(ids)) or "index" in ids
            or any(not re.fullmatch("[a-z0-9]+(?:-[a-z0-9]+)*", x) for x in ids)):
        raise ValueError("The catalogue must use unique URL-safe product IDs.")
    pages = ROOT / "products"
    pages.mkdir(exist_ok=True)
    for item in products:
        (pages / f"{item['id']}.html").write_text(product_page(item), encoding="utf-8", newline="\n")
    (pages / "index.html").write_text(directory(products), encoding="utf-8", newline="\n")
    sitemap(ids)
    print(f"{DOMAIN}: generated {len(products)} product pages")

if __name__ == "__main__":
    main()
