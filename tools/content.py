"""Site content: single source of truth for every generated page.

Edit this file, then run `python3 tools/build.py`.
Items marked VERIFY are proposals or inferences that MABNA should confirm
before going live (company scopes, product mapping, some locations, e-mail).
"""

SITE = {
    "name": "MABNA Holding",
    "email": "info@mabnasteel.com",  # VERIFY
    "domain": "mabnasteel.com",
    "url": "https://mabnasteel.com",
}

STATS = [
    (7, "", "Group companies"),
    (5, "", "Business areas"),
    (8, "", "Industrial projects"),
    (12, "", "Community initiatives"),
    (50, "+", "Products"),
]

# Full-screen slides of the home hero: (business id, wide image).
HERO_SLIDES = [
    ("mining", "business/mining.webp"),
    ("industrial", "business/trading.webp"),
    ("investment", "business/industrial-wide.webp"),
    ("energy", "business/energy-wide.webp"),
    ("trading", "business/investment.webp"),
]

# How the holding works: shown under "About".
PILLARS = [
    ("link", "Integrated value chain",
     "Exploration, production, energy, innovation and trade under one roof, so that every link "
     "strengthens the next."),
    ("clock", "Long-term ownership",
     "We build and hold industrial assets for the long run, investing steadily in capacity, "
     "people and technology."),
    ("shield", "Responsible growth",
     "Clean energy at our industrial sites and lasting partnerships with the regions where we operate."),
]

HERO_PANELS = [
    ("trade-port", "Trade & logistics"),
    ("mining-pit", "Exploration & mining"),
    ("molten-steel", "Steelmaking"),
    ("nano-lab", "Advanced materials"),
    ("wind-solar", "Renewable energy"),
    ("saffron-agri", "Natural resources"),
]

# Ordered as a value chain: from the ground to the market.
BUSINESSES = [
    {
        "id": "mining", "verb": "Explore & extract", "name": "Exploration & Mining",
        "title": "Everything starts in the ground.",
        "text": "MABNA explores, develops and operates mineral deposits in iron ore, copper and "
                "industrial minerals, securing the raw materials on which the rest of the chain depends.",
        "img": "business/mining.webp",
    },
    {
        "id": "industrial", "verb": "Transform", "name": "Industrial Production",
        "title": "Raw materials, made useful.",
        "text": "Steelmaking, grinding media and refractory minerals: the group's plants turn raw "
                "materials into products that other industries run on, with quality controlled from "
                "feed to finished goods.",
        "img": "business/industrial.webp",
    },
    {
        "id": "investment", "verb": "Innovate", "name": "Knowledge-based Investment",
        "title": "Research with a route to scale.",
        "text": "MABNA backs knowledge-based companies and pilot lines in nanomaterials and process "
                "metallurgy, giving new technologies a direct path from the laboratory to the plant.",
        "img": "business/investment.webp",
    },
    {
        "id": "energy", "verb": "Power", "name": "Renewable Energy",
        "title": "Clean power where industry needs it.",
        "text": "Solar capacity built next to industrial sites supplies electricity to production and "
                "to the grid, turning energy from a cost into a strategic asset.",
        "img": "business/energy.webp",
    },
    {
        "id": "trading", "verb": "Deliver", "name": "Mineral & Metal Trading",
        "title": "From our plants to your yard.",
        "text": "A trading platform that connects the group's output, and that of partner producers, "
                "with customers at home and abroad, backed by inspection, documentation and logistics.",
        "img": "business/trading.webp",
    },
]

FAMILIES = {
    "iron": "Iron & steel",
    "copper": "Copper",
    "minerals": "Industrial minerals",
    "advanced": "Advanced materials",
}

PRODUCTS = [
    {"id": "steel-billet", "name": "Steel Billet", "family": "iron", "company": "mabna-foolad-parsian",
     "form": "Square-section cast billets",
     "text": "Semi-finished steel cast in square cross-sections: the primary feedstock for rebar, "
             "wire rod, merchant bars and light sections.",
     "uses": ["Rolling mills", "Rebar & wire rod", "Merchant bars"]},
    {"id": "direct-reduced-iron", "name": "Direct Reduced Iron", "family": "iron", "company": "talayeh-afrooz-tirana",
     "form": "Metallised pellets / lumps",
     "text": "Iron produced by reducing pellets with natural gas below melting point: a clean, "
             "low-residual metallic charge for electric steelmaking.",
     "uses": ["Electric arc furnaces", "Induction furnaces"]},
    {"id": "iron-ore-pellets", "name": "Iron Ore Pellets", "family": "iron", "company": "mabna-foolad-asia",
     "form": "Indurated pellets",
     "text": "Hardened pellets of consistent size and strength, used as the charge of "
             "direct-reduction plants and blast furnaces.",
     "uses": ["Direct reduction", "Blast furnaces"]},
    {"id": "iron-ore-concentrate", "name": "Iron Ore Concentrate", "family": "iron", "company": "mabna-steel-caspian",
     "form": "Fine concentrate",
     "text": "Beneficiated iron ore with upgraded iron content, prepared as feed for pelletising "
             "plants and steelmaking routes.",
     "uses": ["Pelletising plants", "Sinter plants"]},
    {"id": "steel-balls", "name": "Steel Grinding Balls", "family": "iron", "company": "mabna-foolad-parsian",
     "form": "Forged / cast balls, range of diameters",
     "text": "Grinding media engineered for wear resistance and impact toughness, the two factors "
             "that set a mill's cost per tonne.",
     "uses": ["Mineral processing", "Cement mills", "Power plants"]},
    {"id": "copper-cathode", "name": "Copper Cathode", "family": "copper", "company": "mabna-foolad-asia",
     "form": "Electrolytic cathode sheets",
     "text": "High-purity electrolytic copper, the reference form in which refined copper is "
             "traded around the world.",
     "uses": ["Wire & cable", "Copper rod", "Alloys"]},
    {"id": "copper-concentrate", "name": "Copper Concentrate", "family": "copper", "company": "mabna-steel-caspian",
     "form": "Flotation concentrate",
     "text": "Concentrate of copper sulphide ore produced by flotation, supplied as feed material "
             "for smelters and refineries.",
     "uses": ["Copper smelters", "Refineries"]},
    {"id": "chromite-sand", "name": "Chromite Sand", "family": "minerals", "company": "dirgodaz-azar-mahan",
     "form": "Graded foundry sand",
     "text": "Foundry sand with high refractoriness and thermal conductivity, used for moulds and "
             "cores in demanding steel castings.",
     "uses": ["Steel foundries", "Ladle filler sand", "Refractories"]},
    {"id": "magnesium-carbonate", "name": "Magnesium Carbonate", "family": "minerals", "company": "dirgodaz-azar-mahan",
     "form": "White powder",
     "text": "A white mineral valued for its purity and thermal behaviour: raw material for "
             "refractories and a functional industrial filler.",
     "uses": ["Refractories", "Rubber & plastics", "Fillers"]},
    {"id": "nano", "name": "Nanomaterials", "family": "advanced", "company": "arna-nano-faravar",
     "form": "Engineered nano-powders",
     "text": "Nano-scale powders engineered for advanced coatings, composites and "
             "high-performance industrial additives.",
     "uses": ["Coatings", "Polymer composites", "Additives"]},
]

AREA_LABELS = {
    "energy": "Renewable energy",
    "industrial": "Industrial production",
    "investment": "Knowledge-based",
    "mining": "Mining",
}

HIGHLIGHT_PROVINCES = ["Isfahan", "Yazd", "Kerman", "Razavi Khorasan"]

# A site groups one or more projects at the same city / area.
SITES = {
    "tiran": {"name": "Tiran", "province": "Isfahan", "lat": 32.70, "lon": 51.15},
    "neystanak": {"name": "Neystanak", "province": "Isfahan", "lat": 32.86, "lon": 53.09},  # VERIFY
    "bardaskan": {"name": "Anabad, Bardaskan", "province": "Razavi Khorasan", "lat": 35.26, "lon": 57.97},
    "yazd": {"name": "Yazd", "province": "Yazd", "lat": 31.90, "lon": 54.37},  # VERIFY
    "mahan": {"name": "Mahan", "province": "Kerman", "lat": 30.06, "lon": 57.29},
    "fahraj": {"name": "Fahraj", "province": "Kerman", "lat": 28.95, "lon": 58.88},
}

PROJECTS = [
    {"id": "tiran-solar", "name": "Tiran Solar Power Plant", "site": "tiran", "area": "energy",
     "company": "talayeh-afrooz-tirana", "img": "business/energy-wide.webp",
     "text": "A utility-scale photovoltaic plant supplying clean electricity to the Tiran industrial site and to the grid."},
    {"id": "tirana-steel", "name": "Tirana Steelmaking Factory", "site": "tiran", "area": "industrial",
     "company": "talayeh-afrooz-tirana", "img": "business/trading.webp",
     "text": "Steelmaking capacity at Tiran, converting iron units into semi-finished steel."},
    {"id": "fpa-pilot", "name": "Ferro Poulad Alborz Knowledge-based Pilot", "site": "tiran", "area": "investment",
     "company": "ferro-poulad-alborz", "img": "business/industrial-wide.webp",
     "text": "A pilot line that validates new metallurgical processes before industrial scale-up."},
    {"id": "neystanak", "name": "Neystanak Copper Mine", "site": "neystanak", "area": "mining",
     "company": None, "img": "hero/mining-pit.webp",
     "text": "Exploration and development of a copper deposit to secure concentrate for the group."},
    {"id": "iman", "name": "Iman Mine Operations", "site": "bardaskan", "area": "mining",
     "company": None, "img": "business/mining.webp",
     "text": "Extraction and mine operations in the Bardaskan mineral district."},
    {"id": "arna", "name": "Arna Nano Faravar", "site": "yazd", "area": "investment",
     "company": "arna-nano-faravar", "img": "hero/nano-lab.webp",
     "text": "Development and production platform for engineered nanomaterials."},
    {"id": "dirgodaz", "name": "Dirgodaz Azar Mahan", "site": "mahan", "area": "industrial",
     "company": "dirgodaz-azar-mahan", "img": "business/investment.webp",
     "text": "Processing plant for refractory raw materials and foundry minerals."},
    {"id": "fahraj", "name": "Fahraj Iron Mine", "site": "fahraj", "area": "mining",
     "company": None, "img": "business/mining.webp",
     "text": "Iron ore extraction supplying the group's steel value chain."},
]

# VERIFY: scopes, focus and product mapping are proposals based on each
# company's name, business area and the projects it is associated with.
COMPANIES = [
    {
        "slug": "mabna-foolad-asia",
        "name": "Mabna Foolad Asia",
        "areas": ["trading"],
        "region": "Iran & regional markets",
        "cover": "business/trading.webp",
        "tagline": "Steel and raw materials, traded with the reach of a group.",
        "lead": "Trading in metals is about trust as much as tonnage. We turn the group's production into dependable supply.",
        "intro": "Mabna Foolad Asia is the trading arm of MABNA Holding. It connects producers and "
                 "industrial buyers of iron, steel and copper products at home and abroad.",
        "about": [
            "The company builds long-term relationships with mills, mines and end users, and backs "
            "every contract with clear specifications, independent inspection and transparent "
            "documentation.",
            "Sitting inside a group that also explores, mines and produces gives it a direct view of "
            "the whole value chain. That proximity makes it possible to plan volumes, secure quality "
            "at the source and respond quickly when markets move.",
        ],
        "activities": [
            ("ship", "Iron units", "Trading of iron ore pellets, concentrate and direct reduced iron."),
            ("layers", "Semi-finished steel", "Supply of billet to rolling mills and re-rollers."),
            ("bolt", "Copper", "Cathode and concentrate sourcing and sales."),
            ("check", "Assurance", "Logistics, inspection and export documentation."),
        ],
        "quote": "From the mine gate to the customer's yard, every shipment carries the group's name.",
        "panels": ["trade-port", "molten-steel", "mining-pit"],
    },
    {
        "slug": "mabna-foolad-parsian",
        "name": "Mabna Foolad Parsian",
        "areas": ["industrial", "trading"],
        "region": "Iran",
        "cover": "hero/molten-steel.webp",
        "tagline": "Turning steel into the products industry relies on.",
        "lead": "Our steel is measured by how long it lasts in our customers' operations.",
        "intro": "Mabna Foolad Parsian produces and supplies steel products for industrial customers, "
                 "from semi-finished billet to grinding media for mining and cement plants.",
        "about": [
            "The company combines production know-how with an understanding of how its products "
            "perform in the field. Grinding balls, for example, are specified around wear rate and "
            "impact toughness, because that is what determines a mill's cost per tonne.",
            "Working alongside the group's mining and trading companies, Mabna Foolad Parsian "
            "benefits from secure access to raw materials and a direct route to market.",
        ],
        "activities": [
            ("factory", "Billet production", "Production and supply of steel billet."),
            ("circle", "Grinding media", "Steel balls for mineral processing and cement mills."),
            ("tool", "Technical support", "Product selection and in-mill performance follow-up."),
            ("check", "Quality control", "Traceability from raw material to delivery."),
        ],
        "quote": "Steel that earns its place in the mill, one tonne at a time.",
        "panels": ["molten-steel", "trade-port", "mining-pit"],
    },
    {
        "slug": "mabna-steel-caspian",
        "name": "Mabna Steel Caspian",
        "areas": ["trading", "mining"],
        "region": "Caspian region",
        "cover": "business/mining.webp",
        "tagline": "Connecting mineral resources with regional markets.",
        "lead": "Reliable raw materials are the first link of a strong value chain.",
        "intro": "Mabna Steel Caspian extends the group's reach towards the Caspian region, supplying "
                 "iron ore and copper raw materials to processors and steelmakers.",
        "about": [
            "Mabna Steel Caspian concentrates on the upstream end of the chain: sourcing concentrate, "
            "organising its transport and matching each grade with the right customer.",
            "Close cooperation with the group's exploration and mining activities gives the company "
            "visibility on future volumes and the ability to commit to long-term supply.",
        ],
        "activities": [
            ("mountain", "Iron ore", "Supply of iron ore concentrate to pellet plants."),
            ("bolt", "Copper", "Copper concentrate sourcing and sales."),
            ("ship", "Logistics", "Regional freight and port coordination."),
            ("layers", "Blending", "Grade blending and quality assurance."),
        ],
        "quote": "We match the right grade with the right customer, shipment after shipment.",
        "panels": ["mining-pit", "trade-port", "wind-solar"],
    },
    {
        "slug": "talayeh-afrooz-tirana",
        "name": "Talayeh Afrooz Tirana",
        "short": "T.A.T.CO",
        "areas": ["industrial", "energy"],
        "region": "Tiran, Isfahan",
        "cover": "business/energy.webp",
        "tagline": "Steelmaking and solar power, side by side in Tiran.",
        "lead": "We are designing an industrial site where steel and clean energy are made in the same place.",
        "intro": "Talayeh Afrooz Tirana (T.A.T.CO) develops the group's industrial and energy projects in "
                 "Tiran, Isfahan province: a steelmaking factory and a solar power plant built to work together.",
        "about": [
            "Steelmaking is energy-intensive. By pairing its steel factory with a solar plant on the same "
            "territory, T.A.T.CO is creating an industrial site where part of the electricity it "
            "consumes comes from a clean, local source.",
            "The Tiran site also hosts the knowledge-based pilot run by Ferro Poulad Alborz, making it "
            "the place where the group's production, energy and innovation meet.",
        ],
        "activities": [
            ("factory", "Steelmaking", "Development of the Tirana Steelmaking Factory."),
            ("sun", "Solar power", "Construction and operation of the Tiran Solar Power Plant."),
            ("layers", "Iron units", "Direct reduced iron for electric steelmaking."),
            ("people", "Local partnerships", "Site development with the Tiran community."),
        ],
        "quote": "An industrial site designed to make steel and clean energy in the same place.",
        "panels": ["molten-steel", "wind-solar", "trade-port"],
    },
    {
        "slug": "arna-nano-faravar",
        "name": "Arna Nano Faravar",
        "areas": ["investment"],
        "region": "Yazd province",  # VERIFY
        "cover": "hero/nano-lab.webp",
        "tagline": "Engineering materials at the nanoscale.",
        "lead": "Small particles, large consequences for the performance of materials.",
        "intro": "Arna Nano Faravar is a knowledge-based company in which MABNA invests to develop and "
                 "produce nanomaterials for industrial applications.",
        "about": [
            "At the nanoscale, properties change: a powder can become harder, more conductive or more "
            "reactive simply because of the size and shape of its particles. Arna Nano Faravar turns "
            "these effects into products industry can use.",
            "As part of MABNA Holding, the company combines the agility of a research team with the "
            "industrial base, raw materials and market access of a larger group.",
        ],
        "activities": [
            ("atom", "Research", "Development of new nanomaterials."),
            ("flask", "Production", "Nano-powders manufactured for industrial use."),
            ("tool", "Application testing", "Trials with industrial partners."),
            ("arrow", "Scale-up", "Technology transfer from laboratory to plant."),
        ],
        "quote": "We engineer what happens at a billionth of a metre.",
        "panels": ["nano-lab", "molten-steel", "wind-solar"],
    },
    {
        "slug": "ferro-poulad-alborz",
        "name": "Ferro Poulad Alborz",
        "areas": ["investment", "industrial"],
        "region": "Tiran, Isfahan",
        "cover": "business/industrial.webp",
        "tagline": "Proving new process technologies before they scale.",
        "lead": "We take ideas out of the laboratory and test them where steel is actually made.",
        "intro": "Ferro Poulad Alborz runs the group's knowledge-based pilot in Tiran, where new "
                 "metallurgical processes are tested, measured and prepared for industrial scale.",
        "about": [
            "Between a laboratory result and a full-scale plant lies a pilot. Ferro Poulad Alborz builds "
            "and operates pilot lines that show how a process behaves with real raw materials and real "
            "operating constraints.",
            "Located next to the group's steelmaking and solar projects in Tiran, the pilot benefits "
            "from shared infrastructure and immediate feedback from production teams.",
        ],
        "activities": [
            ("factory", "Pilot lines", "Design and operation of pilot installations."),
            ("flask", "Process development", "New routes in ferrous metallurgy."),
            ("arrow", "Scale-up", "Engineering support from pilot to plant."),
            ("people", "Research partners", "Cooperation with universities and research centres."),
        ],
        "quote": "A good pilot answers in months what a full plant would answer in years.",
        "panels": ["nano-lab", "molten-steel", "mining-pit"],
    },
    {
        "slug": "dirgodaz-azar-mahan",
        "name": "Dirgodaz Azar Mahan",
        "short": "KAZAR",
        "areas": ["industrial"],
        "region": "Mahan, Kerman",
        "cover": "business/investment.webp",
        "tagline": "Refractory minerals for high-temperature industry.",
        "lead": "Materials that hold their ground when everything around them melts.",
        "intro": "Dirgodaz Azar Mahan processes refractory raw materials and foundry minerals at its "
                 "plant in Mahan, Kerman province, for industries that operate at the highest temperatures.",
        "about": [
            "Furnaces, ladles and moulds depend on materials that keep their shape and strength in "
            "extreme heat. Dirgodaz Azar Mahan prepares minerals such as chromite sand and magnesium "
            "carbonate for refractory producers and steel foundries.",
            "Kerman province is one of Iran's major mineral regions: the plant sits close to its raw "
            "materials and to the group's mining activities.",
        ],
        "activities": [
            ("flame", "Refractory minerals", "Processing of refractory raw materials."),
            ("layers", "Foundry sand", "Graded chromite sand for steel castings."),
            ("flask", "Magnesium carbonate", "For refractories and industrial fillers."),
            ("check", "To specification", "Grading, drying and packaging."),
        ],
        "quote": "Heat is our customers' daily reality. Resisting it is our job.",
        "panels": ["mining-pit", "molten-steel", "trade-port"],
    },
]
