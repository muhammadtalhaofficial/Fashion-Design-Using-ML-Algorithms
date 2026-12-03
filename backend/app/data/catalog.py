"""Server-side SELLA catalogue.

Mirrors the storefront catalogue (ids, prices, colour families, size charts and
season-to-date sales) so the API can compute real recommendations, fit and
demand over the same data the frontend shows. Product imagery stays on the
frontend; the API only ever returns product *ids*, which the client resolves.
"""

from __future__ import annotations

# Standard body-measurement ranges (cm) per size.
_CHART_RANGES: dict[str, dict[str, tuple[int, int]]] = {
    "XS": {"chest": (86, 91), "waist": (71, 76), "hips": (88, 93)},
    "S": {"chest": (91, 96), "waist": (76, 81), "hips": (93, 98)},
    "M": {"chest": (96, 101), "waist": (81, 86), "hips": (98, 102)},
    "L": {"chest": (101, 106), "waist": (87, 92), "hips": (102, 107)},
    "XL": {"chest": (106, 112), "waist": (92, 98), "hips": (107, 113)},
    "XXL": {"chest": (112, 118), "waist": (98, 104), "hips": (113, 119)},
}

SIZES = ["XS", "S", "M", "L", "XL", "XXL"]


def size_chart(stock: dict[str, bool]) -> list[dict]:
    """Build a size chart; sizes default to in-stock except XXL."""
    rows = []
    for size in SIZES:
        default = False if size == "XXL" else True
        rows.append(
            {
                "size": size,
                "chest": _CHART_RANGES[size]["chest"],
                "waist": _CHART_RANGES[size]["waist"],
                "hips": _CHART_RANGES[size]["hips"],
                "inStock": stock.get(size, default),
            }
        )
    return rows


PRODUCTS: list[dict] = [
    {
        "id": "sky-rain-shell",
        "name": "Sky Rain Shell",
        "category": "Outerwear",
        "gender": "Women",
        "priceUsd": 420,
        "colors": [{"name": "Sky", "family": "bright"}, {"name": "Ink", "family": "dark"}],
        "sizeChart": size_chart({"XS": True, "S": True, "M": True, "L": True, "XL": True}),
        "unitsSold": 1840,
        "onHand": 190,
    },
    {
        "id": "stone-anorak",
        "name": "Stone Anorak",
        "category": "Outerwear",
        "gender": "Unisex",
        "priceUsd": 325,
        "colors": [{"name": "Stone", "family": "neutral"}, {"name": "Sand", "family": "warm"}],
        "sizeChart": size_chart({"XS": True, "S": True, "M": True, "L": True, "XL": True, "XXL": True}),
        "unitsSold": 2570,
        "onHand": 185,
    },
    {
        "id": "navy-insulated-shell",
        "name": "Navy Insulated Shell",
        "category": "Outerwear",
        "gender": "Men",
        "priceUsd": 455,
        "colors": [{"name": "Navy", "family": "dark"}, {"name": "Graphite", "family": "dark"}],
        "sizeChart": size_chart({"XS": False, "S": True, "M": True, "L": True, "XL": True}),
        "unitsSold": 1120,
        "onHand": 1900,
    },
    {
        "id": "graphite-rain-parka",
        "name": "Graphite Rain Parka",
        "category": "Outerwear",
        "gender": "Unisex",
        "priceUsd": 480,
        "colors": [{"name": "Graphite", "family": "dark"}, {"name": "Stone", "family": "neutral"}],
        "sizeChart": size_chart({"S": True, "M": True, "L": True, "XL": True}),
        "unitsSold": 640,
        "onHand": 560,
    },
    {
        "id": "camel-wool-coat",
        "name": "Oversized Wool Coat",
        "category": "Tailoring",
        "gender": "Women",
        "priceUsd": 895,
        "colors": [{"name": "Camel", "family": "warm"}, {"name": "Charcoal", "family": "dark"}],
        "sizeChart": size_chart({}),
        "unitsSold": 980,
        "onHand": 95,
    },
    {
        "id": "cable-turtleneck",
        "name": "Cable Turtleneck Knit",
        "category": "Knitwear",
        "gender": "Women",
        "priceUsd": 295,
        "colors": [{"name": "Cream", "family": "warm"}, {"name": "Navy", "family": "dark"}],
        "sizeChart": size_chart({}),
        "unitsSold": 420,
        "onHand": 980,
    },
    {
        "id": "navy-tailored-trouser",
        "name": "Tailored Wool Trouser",
        "category": "Trousers",
        "gender": "Women",
        "priceUsd": 265,
        "colors": [{"name": "Navy", "family": "dark"}, {"name": "Stone", "family": "neutral"}],
        "sizeChart": size_chart({}),
        "unitsSold": 1340,
        "onHand": 980,
    },
    {
        "id": "quilted-day-bag",
        "name": "Quilted Day Bag",
        "category": "Accessories",
        "gender": "Women",
        "priceUsd": 540,
        "colors": [{"name": "Navy", "family": "dark"}, {"name": "Blush", "family": "warm"}],
        "sizeChart": size_chart({}),
        "unitsSold": 220,
        "onHand": 760,
    },
]

_BY_ID = {p["id"]: p for p in PRODUCTS}


def get_product(product_id: str) -> dict | None:
    return _BY_ID.get(product_id)
