"""Site content: single source of truth for the home page and company pages.

Edit this file, then run `python3 tools/build.py` to regenerate the HTML.
Items marked VERIFY are inferred from the reference screenshots and should be
confirmed by MABNA before going live.
"""

SITE = {
    "name": "MABNA Holding",
    "tagline": "Industry, investment and a shared horizon",
    "email": "info@mabnasteel.com",  # VERIFY
    "domain": "mabnasteel.com",
}

STATS = [
    (7, "Group companies"),
    (5, "Business areas"),
    (8, "Industrial projects"),
    (12, "Community initiatives"),
    (50, "Products"),
    (7, "Business partners"),
]

HERO_PANELS = [
    ("trade-port", "Trade & logistics"),
    ("mining-pit", "Exploration & mining"),
    ("molten-steel", "Steelmaking"),
    ("nano-lab", "Nanotechnology"),
    ("wind-solar", "Renewable energy"),
    ("saffron-agri", "Natural resources"),
]

BUSINESSES = [
    {
        "id": "trading",
        "name": "Mineral & Metal Trading",
        "short": "Steel, iron ore and copper, sourced and delivered from origin to destination.",
        "text": "Sourcing, trading and delivering steel, iron ore and copper products for domestic "
                "and international customers, backed by quality control and dependable logistics.",
        "img": "business/trading.jpg",
    },
    {
        "id": "investment",
        "name": "Knowledge-based Investment",
        "short": "Backing research-driven companies that turn science into industrial value.",
        "text": "Investing in and developing knowledge-based companies and pilot plants, from "
                "advanced materials and nanotechnology to new process technologies.",
        "img": "business/investment.jpg",
    },
    {
        "id": "industrial",
        "name": "Industrial Production",
        "short": "Steelmaking, processing and manufacturing at industrial scale.",
        "text": "Production capacity that converts raw materials into semi-finished and finished "
                "products: steel, grinding media, refractories and engineered materials.",
        "img": "business/industrial.jpg",
    },
    {
        "id": "energy",
        "name": "Renewable Energy",
        "short": "Solar generation that powers industry and feeds the grid.",
        "text": "Developing solar power plants that supply clean electricity to industrial sites "
                "and to the national grid, with energy treated as a strategic asset.",
        "img": "business/energy.jpg",
    },
    {
        "id": "mining",
        "name": "Exploration & Mining",
        "short": "Exploration, extraction and mine operations for strategic minerals.",
        "text": "Mineral exploration, extraction and mine operations for iron ore, copper and "
                "industrial minerals, securing raw materials for the whole value chain.",
        "img": "business/mining.jpg",
    },
]

PRODUCTS = [
    {
        "id": "nano", "name": "Nano materials", "company": "arna-nano-faravar",
        "text": "Engineered nano-scale powders developed for advanced coatings, composites and "
                "high-performance industrial additives.",
        "uses": ["Coatings & paints", "Polymer composites", "Industrial additives"],
    },
    {
        "id": "steel-billet", "name": "Steel Billet", "company": "mabna-foolad-parsian",
        "text": "Semi-finished steel cast in square cross-sections: the primary feedstock for "
                "rebar, wire rod, merchant bars and light sections.",
        "uses": ["Rolling mills", "Rebar & wire rod", "Merchant bars"],
    },
    {
        "id": "copper-cathode", "name": "Copper Cathode", "company": "mabna-foolad-asia",
        "text": "High-purity electrolytic copper sheets, the reference form in which refined "
                "copper is traded worldwide.",
        "uses": ["Wire & cable", "Copper rod", "Alloys & castings"],
    },
    {
        "id": "iron-ore-concentrate", "name": "Iron Ore Concentrate", "company": "mabna-steel-caspian",
        "text": "Beneficiated iron ore with upgraded iron content, prepared as feed for "
                "pelletising plants and steelmaking routes.",
        "uses": ["Pelletising plants", "Sinter plants", "Steelmaking"],
    },
    {
        "id": "copper-concentrate", "name": "Copper Concentrate", "company": "mabna-steel-caspian",
        "text": "Flotation concentrate of copper sulphide ore, supplied as feed material for "
                "smelters and refineries.",
        "uses": ["Copper smelters", "Refineries"],
    },
    {
        "id": "steel-balls", "name": "Steel Balls", "company": "mabna-foolad-parsian",
        "text": "Grinding media in a range of diameters, designed for wear resistance and "
                "impact toughness in ball mills.",
        "uses": ["Mineral processing", "Cement mills", "Power plants"],
    },
    {
        "id": "iron-ore-pellets", "name": "Iron Ore Pellets", "company": "mabna-foolad-asia",
        "text": "Indurated pellets with consistent size and strength, used as charge for "
                "direct-reduction plants and blast furnaces.",
        "uses": ["Direct reduction", "Blast furnaces"],
    },
    {
        "id": "magnesium-carbonate", "name": "Magnesium Carbonate", "company": "dirgodaz-azar-mahan",
        "text": "White mineral powder valued for its purity and thermal behaviour, used as a raw "
                "material for refractories and as an industrial filler.",
        "uses": ["Refractories", "Rubber & plastics", "Industrial fillers"],
    },
    {
        "id": "chromite-sand", "name": "Chromite Sand", "company": "dirgodaz-azar-mahan",
        "text": "Foundry sand with high refractoriness and thermal conductivity, used for moulds "
                "and cores in demanding steel castings.",
        "uses": ["Steel foundries", "Ladle well filler", "Refractories"],
    },
    {
        "id": "direct-reduced-iron", "name": "Direct Reduced Iron", "company": "talayeh-afrooz-tirana",
        "text": "Metallised iron produced by reducing pellets with natural gas: a clean, "
                "low-residual feed for electric arc furnace steelmaking.",
        "uses": ["Electric arc furnaces", "Induction furnaces"],
    },
]

AREA_LABELS = {
    "energy": "Renewable energy",
    "industrial": "Industrial production",
    "investment": "Knowledge-based",
    "mining": "Exploration & mining",
}

# Province coordinates are percentages on assets/img/projects/iran-atlas.jpg
PROVINCES = {
    "isfahan": ("Isfahan", 37.7, 46.6),
    "yazd": ("Yazd", 54.3, 52.3),
    "kerman": ("Kerman", 63.0, 64.0),
    "razavi-khorasan": ("Razavi Khorasan", 69.8, 30.7),
}

PROJECTS = [
    {"name": "Tiran Solar Power Plant", "place": "Tiran, Isfahan", "province": "isfahan",
     "area": "energy", "company": "talayeh-afrooz-tirana", "img": "business/energy-wide.jpg",
     "text": "A utility-scale photovoltaic plant supplying clean electricity to the Tiran industrial site and the grid."},
    {"name": "Tirana Steelmaking Factory", "place": "Tiran, Isfahan", "province": "isfahan",
     "area": "industrial", "company": "talayeh-afrooz-tirana", "img": "business/trading.jpg",
     "text": "Steelmaking capacity at Tiran, converting iron units into semi-finished steel."},
    {"name": "Ferro Poulad Alborz Knowledge-based Pilot", "place": "Tiran, Isfahan", "province": "isfahan",
     "area": "investment", "company": "ferro-poulad-alborz", "img": "business/industrial-wide.jpg",
     "text": "A pilot line that validates new process technologies before industrial scale-up."},
    {"name": "Iman Mine Operations", "place": "Anabad, Bardaskan, Razavi Khorasan", "province": "razavi-khorasan",
     "area": "mining", "company": None, "img": "business/mining.jpg",
     "text": "Extraction and mine operations in the Bardaskan mineral district."},
    {"name": "Neystanak Copper Mine", "place": "Isfahan province", "province": "isfahan",  # VERIFY location
     "area": "mining", "company": None, "img": "hero/mining-pit.jpg",
     "text": "Exploration and development of a copper deposit to secure copper concentrate."},
    {"name": "Fahraj Iron Mine", "place": "Fahraj, Kerman", "province": "kerman",
     "area": "mining", "company": None, "img": "business/mining.jpg",
     "text": "Iron ore extraction supplying the group's steel value chain."},
    {"name": "Arna Nano Faravar", "place": "Yazd province", "province": "yazd",  # VERIFY location
     "area": "investment", "company": "arna-nano-faravar", "img": "business/industrial.jpg",
     "text": "Production and development platform for engineered nanomaterials."},
    {"name": "Dirgodaz Azar Mahan", "place": "Mahan, Kerman", "province": "kerman",
     "area": "industrial", "company": "dirgodaz-azar-mahan", "img": "business/investment.jpg",
     "text": "Processing plant for refractory raw materials and foundry minerals."},
]

# VERIFY: business areas, focus and product mapping are inferred from names and
# the reference site; descriptions are proposals to be validated by each company.
COMPANIES = [
    {
        "slug": "mabna-foolad-asia",
        "name": "Mabna Foolad Asia",
        "areas": ["trading"],
        "region": "Iran & regional markets",
        "tagline": "Steel and raw materials, traded with the reach of a group.",
        "intro": "Mabna Foolad Asia is the trading arm of MABNA Holding. It connects producers "
                 "and industrial buyers of steel, iron ore and copper, and turns the group's "
                 "production into dependable supply for its customers.",
        "about": [
            "Trading in metals is about trust as much as tonnage. Mabna Foolad Asia builds "
            "long-term relationships with mills, mines and end users, and backs every contract "
            "with clear specifications, independent inspection and transparent documentation.",
            "Because it sits inside a group that also explores, mines and produces, the company "
            "has a direct view of the full value chain. That proximity allows it to plan volumes, "
            "secure quality at the source and respond quickly when markets move.",
        ],
        "activities": [
            "Trading of iron ore pellets, concentrate and direct reduced iron",
            "Supply of semi-finished steel such as billet",
            "Copper cathode and concentrate trading",
            "Logistics, quality inspection and export documentation",
        ],
        "quote": "From the mine gate to the customer's yard, every shipment carries the group's name.",
        "panels": ["trade-port", "molten-steel", "mining-pit"],
        "feature": "business/trading.jpg",
    },
    {
        "slug": "mabna-foolad-parsian",
        "name": "Mabna Foolad Parsian",
        "areas": ["industrial", "trading"],
        "region": "Iran",
        "tagline": "Turning steel into the products industry relies on.",
        "intro": "Mabna Foolad Parsian focuses on steel products for industrial customers, "
                 "from semi-finished billet to grinding media used in mining and cement plants.",
        "about": [
            "The company combines production know-how with an understanding of how its products "
            "perform in the field. Steel balls for ball mills, for example, are specified around "
            "wear rate and impact toughness, because that is what determines the customer's cost "
            "per tonne milled.",
            "Working alongside the group's trading and mining companies, Mabna Foolad Parsian "
            "benefits from secure access to raw materials and a direct route to market.",
        ],
        "activities": [
            "Production and supply of steel billet",
            "Grinding media for mineral processing and cement",
            "Technical support on product selection and performance",
            "Quality control from raw material to delivery",
        ],
        "quote": "Steel that is measured by how long it lasts in our customers' operations.",
        "panels": ["molten-steel", "trade-port", "mining-pit"],
        "feature": "business/industrial.jpg",
    },
    {
        "slug": "mabna-steel-caspian",
        "name": "Mabna Steel Caspian",
        "areas": ["trading", "mining"],
        "region": "Caspian region",
        "tagline": "Connecting mineral resources with regional markets.",
        "intro": "Mabna Steel Caspian extends the group's reach towards the Caspian region, "
                 "supplying iron ore and copper raw materials to processors and steelmakers.",
        "about": [
            "Raw materials are the foundation of every steel and copper product. Mabna Steel "
            "Caspian concentrates on the upstream end of the chain: sourcing concentrate, "
            "organising its transport and matching each grade with the right customer.",
            "Close cooperation with the group's exploration and mining activities gives the "
            "company visibility on future volumes and the ability to commit to long-term supply.",
        ],
        "activities": [
            "Supply of iron ore concentrate",
            "Copper concentrate sourcing and sales",
            "Regional logistics and freight coordination",
            "Grade blending and quality assurance",
        ],
        "quote": "Reliable raw materials are the first link in a strong value chain.",
        "panels": ["mining-pit", "trade-port", "wind-solar"],
        "feature": "business/mining.jpg",
    },
    {
        "slug": "talayeh-afrooz-tirana",
        "name": "Talayeh Afrooz Tirana",
        "short": "T.A.T.CO",
        "areas": ["industrial", "energy"],
        "region": "Tiran, Isfahan",
        "tagline": "Steelmaking and solar power, side by side in Tiran.",
        "intro": "Talayeh Afrooz Tirana (T.A.T.CO) develops the group's industrial and energy "
                 "projects in Tiran, Isfahan province, where a steelmaking factory and a solar "
                 "power plant are being built to work together.",
        "about": [
            "Steelmaking is energy-intensive. By pairing its steel factory with a solar power "
            "plant on the same territory, T.A.T.CO is designing an industrial site where part of "
            "the electricity it consumes comes from a clean, local source.",
            "The Tiran site is also home to a knowledge-based pilot run with Ferro Poulad Alborz, "
            "making it the place where the group's production, energy and innovation meet.",
        ],
        "activities": [
            "Development of the Tirana Steelmaking Factory",
            "Construction and operation of the Tiran Solar Power Plant",
            "Production of iron units for electric steelmaking",
            "Site development and local partnerships in Tiran",
        ],
        "quote": "An industrial site designed to make steel and clean energy in the same place.",
        "panels": ["molten-steel", "wind-solar", "trade-port"],
        "feature": "business/energy-wide.jpg",
    },
    {
        "slug": "arna-nano-faravar",
        "name": "Arna Nano Faravar",
        "areas": ["investment"],
        "region": "Yazd province",  # VERIFY
        "tagline": "Engineering materials at the nanoscale.",
        "intro": "Arna Nano Faravar is a knowledge-based company in which MABNA invests to "
                 "develop and produce nanomaterials for industrial applications.",
        "about": [
            "Properties change at the nanoscale: a powder can become harder, more conductive or "
            "more reactive simply because of the size and shape of its particles. Arna Nano "
            "Faravar works on turning these effects into products that industry can use.",
            "As part of MABNA Holding, the company combines the agility of a research team with "
            "the industrial base, raw materials and market access of a larger group.",
        ],
        "activities": [
            "Research and development of nanomaterials",
            "Production of nano powders for industrial use",
            "Application testing with industrial partners",
            "Technology transfer from laboratory to plant",
        ],
        "quote": "Small particles, large consequences for the performance of materials.",
        "panels": ["nano-lab", "molten-steel", "wind-solar"],
        "feature": "business/industrial.jpg",
    },
    {
        "slug": "ferro-poulad-alborz",
        "name": "Ferro Poulad Alborz",
        "areas": ["investment", "industrial"],
        "region": "Tiran, Isfahan",
        "tagline": "Proving new process technologies before they scale.",
        "intro": "Ferro Poulad Alborz runs the group's knowledge-based pilot in Tiran, where new "
                 "metallurgical processes are tested, measured and prepared for industrial scale.",
        "about": [
            "Between a laboratory result and a full-scale plant lies a pilot. Ferro Poulad "
            "Alborz exists to make that step safely: it builds and operates pilot lines that "
            "show how a process behaves with real raw materials and real operating constraints.",
            "Located next to the group's steelmaking and solar projects in Tiran, the pilot "
            "benefits from shared infrastructure and from immediate feedback from production teams.",
        ],
        "activities": [
            "Design and operation of pilot lines",
            "Process development in ferrous metallurgy",
            "Engineering support for scale-up",
            "Cooperation with universities and research centres",
        ],
        "quote": "We take ideas out of the laboratory and test them where steel is actually made.",
        "panels": ["nano-lab", "molten-steel", "mining-pit"],
        "feature": "business/industrial-wide.jpg",
    },
    {
        "slug": "dirgodaz-azar-mahan",
        "name": "Dirgodaz Azar Mahan",
        "short": "KAZAR",
        "areas": ["industrial"],
        "region": "Mahan, Kerman",
        "tagline": "Refractory minerals for high-temperature industry.",
        "intro": "Dirgodaz Azar Mahan processes refractory raw materials and foundry minerals at "
                 "its plant in Mahan, Kerman province, supplying industries that operate at the "
                 "highest temperatures.",
        "about": [
            "Furnaces, ladles and moulds all depend on materials that keep their shape and "
            "strength in extreme heat. Dirgodaz Azar Mahan prepares minerals such as magnesium "
            "carbonate and chromite sand for refractory producers and steel foundries.",
            "Kerman province is one of Iran's major mineral regions. Being located there keeps "
            "the plant close to its raw materials and to the group's mining activities.",
        ],
        "activities": [
            "Processing of refractory raw materials",
            "Supply of chromite sand to foundries",
            "Magnesium carbonate for refractories and fillers",
            "Grading, drying and packaging to specification",
        ],
        "quote": "Materials that hold their ground when everything around them melts.",
        "panels": ["mining-pit", "molten-steel", "trade-port"],
        "feature": "business/investment.jpg",
    },
]
