from datetime import datetime, timedelta, timezone
from sqlalchemy import select
from sqlalchemy.orm import Session

from .auth import hash_password
from .models import Drink, Order, User

SEED_USERS: list[dict] = [
    {
        "email": "manager@roastcraft.co",
        "full_name": "Clara Lindqvist",
        "password": "RoastManager!2026",
        "role": "manager",
    },
    {
        "email": "barista@roastcraft.co",
        "full_name": "Kenji Sato",
        "password": "RoastBarista!2026",
        "role": "barista",
    },
    {
        "email": "guest@roastcraft.co",
        "full_name": "Nadia Brooks",
        "password": "RoastGuest!2026",
        "role": "customer",
    },
]

SEED_DRINKS: list[dict] = [
    {
        "title": "Velvet Cortado",
        "description": "Double ristretto pulled from washed Ethiopian beans, cut equal-parts with textured whole milk in a fluted Gibraltar glass.",
        "tasting_notes": "Dark cocoa · Toasted hazelnut · Velvety",
        "origin": "Ethiopia Yirgacheffe",
        "image_url": "/images/cortado.jpg",
        "category": "espresso",
        "temperature": "hot",
        "price_cents": 475,
        "is_featured": True,
        "flavor_profile": {"roast": 4, "sweetness": 2, "body": 4, "acidity": 3},
        "recipe": [
            {"name": "Double Ristretto", "color": "#3D231A", "parts": 2},
            {"name": "Steamed Whole Milk", "color": "#EFE2CE", "parts": 2},
            {"name": "Silky Microfoam", "color": "#FBF7F0", "parts": 0.5},
        ],
    },
    {
        "title": "Matcha Oat Cloud",
        "description": "First-harvest ceremonial Uji matcha hand-whisked to order, poured over chilled oat milk and crowned with Madagascar vanilla foam.",
        "tasting_notes": "Sweet umami · Oat cream · Floral finish",
        "origin": "Uji, Kyoto Prefecture",
        "image_url": "/images/matcha.jpg",
        "category": "tea",
        "temperature": "iced",
        "price_cents": 625,
        "is_featured": True,
        "flavor_profile": {"roast": 1, "sweetness": 4, "body": 3, "acidity": 2},
        "recipe": [
            {"name": "Chilled Oat Milk", "color": "#EFE5D5", "parts": 3},
            {"name": "Ceremonial Uji Matcha", "color": "#5F8A47", "parts": 2},
            {"name": "Vanilla Sweet Foam", "color": "#FCF8F2", "parts": 1},
        ],
    },
    {
        "title": "Salted Caramel Cold Brew",
        "description": "18-hour cold-steeped Colombian Huila layered over house-burnt caramel and finished with a cascading sea-salt cream cap.",
        "tasting_notes": "Burnt sugar · Maldon salt · Silky cacao",
        "origin": "Huila, Colombia",
        "image_url": "/images/coldbrew.jpg",
        "category": "cold",
        "temperature": "iced",
        "price_cents": 595,
        "is_featured": True,
        "flavor_profile": {"roast": 4, "sweetness": 4, "body": 4, "acidity": 1},
        "recipe": [
            {"name": "House Burnt Caramel", "color": "#B86B21", "parts": 0.8},
            {"name": "18h Cold Brew", "color": "#261610", "parts": 3.2},
            {"name": "Sea-Salt Cream Cap", "color": "#F8F0E3", "parts": 1.2},
        ],
    },
    {
        "title": "Honey Cinnamon Flat White",
        "description": "Raw wildflower honey and ground Ceylon cinnamon melted into velvety espresso with glossy microfoam poured into handmade stoneware.",
        "tasting_notes": "Wildflower honey · Warm spice · Brioche",
        "origin": "Antigua, Guatemala",
        "image_url": "/images/flatwhite.jpg",
        "category": "milk",
        "temperature": "hot",
        "price_cents": 550,
        "is_featured": False,
        "flavor_profile": {"roast": 3, "sweetness": 4, "body": 4, "acidity": 2},
        "recipe": [
            {"name": "Wildflower Honey", "color": "#D49324", "parts": 0.6},
            {"name": "House Espresso", "color": "#54331E", "parts": 1.8},
            {"name": "Cinnamon Steamed Milk", "color": "#EBD7BF", "parts": 3},
        ],
    },
    {
        "title": "Brown Sugar Shaken Espresso",
        "description": "Blonde espresso hard-shaken over ice with Okinawa muscovado syrup until frothy, finished with a delicate float of chilled oat milk.",
        "tasting_notes": "Muscovado · Caramelized crema · Crisp",
        "origin": "Tarrazu, Costa Rica",
        "image_url": "/images/shaken-espresso.jpg",
        "category": "specialty",
        "temperature": "iced",
        "price_cents": 640,
        "is_featured": True,
        "flavor_profile": {"roast": 3, "sweetness": 4, "body": 3, "acidity": 3},
        "recipe": [
            {"name": "Muscovado Syrup", "color": "#824F22", "parts": 0.7},
            {"name": "Shaken Blonde Espresso", "color": "#6E4124", "parts": 2.3},
            {"name": "Chilled Oat Milk", "color": "#F0E4D4", "parts": 2},
        ],
    },
    {
        "title": "Spiced Cardamom Chai",
        "description": "Single-estate Assam black tea slowly simmered with freshly cracked green cardamom, ginger root, black peppercorn, and steamed milk.",
        "tasting_notes": "Green cardamom · Fresh ginger · Clove",
        "origin": "Assam, India",
        "image_url": "/images/chai.jpg",
        "category": "tea",
        "temperature": "both",
        "price_cents": 525,
        "is_featured": False,
        "flavor_profile": {"roast": 2, "sweetness": 3, "body": 4, "acidity": 2},
        "recipe": [
            {"name": "Assam Chai Concentrate", "color": "#94522A", "parts": 2},
            {"name": "Steamed Milk", "color": "#F3E6D3", "parts": 3},
            {"name": "Cardamom Microfoam", "color": "#FAF3E8", "parts": 0.8},
        ],
    },
    {
        "title": "Midnight Dark Mocha",
        "description": "Single-origin 70% Ecuadorian dark chocolate ganache whisked directly into hot espresso and layered with velvety milk.",
        "tasting_notes": "70% dark cacao · Espresso roast · Fudge",
        "origin": "Esmeraldas, Ecuador",
        "image_url": "/images/mocha.jpg",
        "category": "milk",
        "temperature": "both",
        "price_cents": 610,
        "is_featured": False,
        "flavor_profile": {"roast": 5, "sweetness": 3, "body": 5, "acidity": 1},
        "recipe": [
            {"name": "70% Dark Ganache", "color": "#331D18", "parts": 1},
            {"name": "Double Espresso", "color": "#522E1E", "parts": 1.5},
            {"name": "Velvet Milk", "color": "#DAC3AC", "parts": 2.5},
            {"name": "Cocoa Whip", "color": "#BFA089", "parts": 0.8},
        ],
    },
    {
        "title": "Yuzu Espresso Tonic",
        "description": "Bright Kochi yuzu citrus reduction and crisp botanical tonic water crowned with a slow-poured floral single-origin espresso float.",
        "tasting_notes": "Japanese yuzu · Botanical tonic · Jasmine",
        "origin": "Kochi & Kenya AA",
        "image_url": "/images/yuzu-tonic.jpg",
        "category": "specialty",
        "temperature": "iced",
        "price_cents": 650,
        "is_featured": False,
        "flavor_profile": {"roast": 2, "sweetness": 2, "body": 2, "acidity": 5},
        "recipe": [
            {"name": "Yuzu Citrus Reduction", "color": "#E6BC45", "parts": 1},
            {"name": "Botanical Tonic Water", "color": "#DFEEF5", "parts": 3},
            {"name": "Kenya AA Espresso Float", "color": "#45271A", "parts": 1.5},
        ],
    },
]


def seed_initial_data(db: Session) -> None:
    existing_user = db.scalar(select(User.id).limit(1))
    if existing_user is None:
        for u in SEED_USERS:
            db.add(
                User(
                    email=u["email"],
                    full_name=u["full_name"],
                    password_hash=hash_password(u["password"]),
                    role=u["role"],
                )
            )
        db.flush()

    existing_drink = db.scalar(select(Drink.id).limit(1))
    if existing_drink is not None:
        db.commit()
        return

    drinks_by_title: dict[str, Drink] = {}
    for item in SEED_DRINKS:
        drink = Drink(**item)
        db.add(drink)
        drinks_by_title[item["title"]] = drink

    db.flush()

    now = datetime.now(timezone.utc)
    sample_orders = [
        Order(
            order_code="RC-1041",
            customer_name="Maya Chen",
            drink_id=drinks_by_title["Matcha Oat Cloud"].id,
            drink_title="Matcha Oat Cloud",
            size="large",
            temperature="iced",
            milk="oat",
            espresso_shots=1,
            quantity=1,
            custom_recipe=drinks_by_title["Matcha Oat Cloud"].recipe,
            notes="Light ice, extra vanilla foam",
            total_cents=855,
            status="pending",
            created_at=now - timedelta(minutes=3),
            updated_at=now - timedelta(minutes=3),
        ),
        Order(
            order_code="RC-1040",
            customer_name="Julian Mercer",
            drink_id=drinks_by_title["Velvet Cortado"].id,
            drink_title="Velvet Cortado",
            size="small",
            temperature="hot",
            milk="whole",
            espresso_shots=2,
            quantity=1,
            custom_recipe=drinks_by_title["Velvet Cortado"].recipe,
            notes="For here in warm Gibraltar glass",
            total_cents=475,
            status="preparing",
            created_at=now - timedelta(minutes=7),
            updated_at=now - timedelta(minutes=4),
        ),
        Order(
            order_code="RC-1039",
            customer_name="Elena Rostova",
            drink_id=drinks_by_title["Salted Caramel Cold Brew"].id,
            drink_title="Salted Caramel Cold Brew",
            size="medium",
            temperature="iced",
            milk="oat",
            espresso_shots=2,
            quantity=1,
            custom_recipe=drinks_by_title["Salted Caramel Cold Brew"].recipe,
            notes="",
            total_cents=750,
            status="ready",
            created_at=now - timedelta(minutes=14),
            updated_at=now - timedelta(minutes=2),
        ),
        Order(
            order_code="RC-1038",
            customer_name="Marcus Vance",
            drink_id=drinks_by_title["Brown Sugar Shaken Espresso"].id,
            drink_title="Brown Sugar Shaken Espresso",
            size="medium",
            temperature="iced",
            milk="oat",
            espresso_shots=3,
            quantity=1,
            custom_recipe=drinks_by_title["Brown Sugar Shaken Espresso"].recipe,
            notes="Extra cinnamon dust",
            total_cents=895,
            status="completed",
            created_at=now - timedelta(minutes=28),
            updated_at=now - timedelta(minutes=18),
        ),
    ]
    db.add_all(sample_orders)
    db.commit()
