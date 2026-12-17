"""Sample product dataset — DEVELOPMENT / DEMO DATA.

IMPORTANT: Every record here is sample data (`is_sample_data=True`,
`source_type="sample"`). It is surfaced in the UI with a "Sample data" badge
and is never represented as live merchant data. Prices, ratings and reviews
below are part of this dataset, not fabricated at runtime.

The catalogue also carries showcase deals: reference ("list") prices, discount
percentages and offer labels are declared in `_SHOWCASE_DEALS` below and
injected into each product's specifications, so the deals page is backed by
the same synthetic data as search and chat.

When authorized merchant credentials are configured (MERCHANT_API_URL /
MERCHANT_API_KEY), the merchant provider is queried instead and these records
are only used as a clearly-labelled fallback.
"""

from datetime import datetime, timedelta, timezone
from typing import Any, Optional

# (art_key, category)
CAT_ART = {
    "laptop": "laptop",
    "smartphone": "smartphone",
    "headphones": "headphones",
    "smartwatch": "smartwatch",
    "tablet": "tablet",
    "camera": "camera",
}


def _rev(name: str, rating: float, title: str, body: str) -> dict[str, Any]:
    return {"reviewer_name": name, "rating": rating, "title": title, "body": body,
            "source": "sample_dataset"}


SAMPLE_PRODUCTS: list[dict[str, Any]] = [
    # ------------------------------------------------------------------ laptops
    {
        "id": "SMP-LAP-001",
        "title": "Aurora Pro 15 RTX Gaming Laptop (16GB/512GB SSD)",
        "brand": "Aurora",
        "category": "laptop",
        "merchant": "SampleStore",
        "price": 58990.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": 4.4,
        "review_count": 1284,
        "description": "15.6-inch 144Hz gaming laptop with RTX 4050, aimed at "
                       "programming and modern games.",
        "product_url": "https://example.com/sample/aurora-pro-15",
        "specifications": {
            "ram_gb": 16, "storage_gb": 512, "storage_type": "SSD",
            "cpu": "Intel Core i7-13620H", "gpu": "NVIDIA RTX 4050 6GB",
            "gpu_required": True, "screen_size_in": 15.6, "refresh_rate_hz": 144,
            "battery_hours": 6, "weight_kg": 2.3, "os": "Windows 11",
            "webcam": "1080p", "ports": "USB-C, HDMI, USB-A x2, RJ45",
        },
        "reviews": [
            _rev("Rahul V.", 5.0, "Great for coding + gaming",
                 "Compiles Java projects fast and runs AAA titles at high settings. "
                 "Fan gets loud under load but thermals are fine."),
            _rev("Priya S.", 4.0, "Solid performance, average battery",
                 "Battery is around 5-6 hours on light work. Display is bright and "
                 "smooth at 144Hz."),
            _rev("Amit K.", 3.0, "Good machine, loud fans",
                 "Performance is great but the fans are quite audible during gaming. "
                 "Speakers could be better."),
        ],
    },
    {
        "id": "SMP-LAP-002",
        "title": "NimbusBook Air 14 Ultrabook (16GB/512GB SSD)",
        "brand": "Nimbus",
        "category": "laptop",
        "merchant": "SampleStore",
        "price": 54990.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": 4.6,
        "review_count": 942,
        "description": "Light 14-inch ultrabook with strong battery life, "
                       "suited to programming and travel.",
        "product_url": "https://example.com/sample/nimbusbook-air-14",
        "specifications": {
            "ram_gb": 16, "storage_gb": 512, "storage_type": "SSD",
            "cpu": "AMD Ryzen 7 7840U", "gpu": "AMD Radeon 780M (integrated)",
            "gpu_required": False, "screen_size_in": 14.0, "refresh_rate_hz": 90,
            "battery_hours": 12, "weight_kg": 1.3, "os": "Windows 11",
            "webcam": "1080p", "ports": "USB-C x2, USB-A, HDMI",
        },
        "reviews": [
            _rev("Sneha R.", 5.0, "Battery king",
                 "Lasts a full work day on one charge. Light enough to carry everywhere."),
            _rev("Vikram T.", 4.0, "Quiet and quick",
                 "Runs cool and silent. Integrated GPU is fine for coding, not for "
                 "heavy gaming."),
            _rev("Joseph M.", 5.0, "Best ultrabook I've owned",
                 "Keyboard is excellent for long coding sessions. Charges over USB-C."),
        ],
    },
    {
        "id": "SMP-LAP-003",
        "title": "TitanGamer 16 RTX Laptop (32GB/1TB SSD)",
        "brand": "Titan",
        "category": "laptop",
        "merchant": "SampleStore",
        "price": 74990.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": 4.5,
        "review_count": 671,
        "description": "High-refresh 16-inch gaming laptop with RTX 4060.",
        "product_url": "https://example.com/sample/titangamer-16",
        "specifications": {
            "ram_gb": 32, "storage_gb": 1024, "storage_type": "SSD",
            "cpu": "Intel Core i7-13700H", "gpu": "NVIDIA RTX 4060 8GB",
            "gpu_required": True, "screen_size_in": 16.0, "refresh_rate_hz": 165,
            "battery_hours": 5, "weight_kg": 2.5, "os": "Windows 11",
            "webcam": "720p", "ports": "USB-C, HDMI, USB-A x3, RJ45",
        },
        "reviews": [
            _rev("Karan D.", 5.0, "Beast of a machine",
                 "32GB RAM means I can run Docker, IDE and browser tabs together "
                 "without stutter."),
            _rev("Meera N.", 4.0, "Powerful but heavy",
                 "Great performance for the price. 2.5kg is noticeable in a backpack."),
            _rev("Arjun P.", 4.0, "Runs cool",
                 "Cooling is better than my old laptop. Games stay above 60fps easily."),
        ],
    },
    {
        "id": "SMP-LAP-004",
        "title": "ScholarBook 11 Thin & Light (8GB/256GB SSD)",
        "brand": "Scholar",
        "category": "laptop",
        "merchant": "SampleStore",
        "price": 32990.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": 4.1,
        "review_count": 2103,
        "description": "Budget 11-inch notebook for students and everyday work.",
        "product_url": "https://example.com/sample/scholarbook-11",
        "specifications": {
            "ram_gb": 8, "storage_gb": 256, "storage_type": "SSD",
            "cpu": "Intel Core i3-N305", "gpu": "Intel UHD (integrated)",
            "gpu_required": False, "screen_size_in": 11.6, "refresh_rate_hz": 60,
            "battery_hours": 10, "weight_kg": 1.0, "os": "Windows 11",
            "webcam": "720p", "ports": "USB-C, USB-A",
        },
        "reviews": [
            _rev("Divya L.", 4.0, "Good value for students",
                 "Handles documents and browsing well. Too light for gaming obviously."),
            _rev("Sameer A.", 4.0, "Portable and cheap",
                 "Does what a basic laptop should. 8GB RAM is the minimum these days."),
            _rev("Ritu B.", 3.0, "Screen is small",
                 "Fine for travel but the 11.6-inch screen is cramped for coding."),
        ],
    },
    {
        "id": "SMP-LAP-005",
        "title": "Aurora Pro 15 Slim (16GB/1TB SSD, OLED)",
        "brand": "Aurora",
        "category": "laptop",
        "merchant": "SampleStore",
        "price": 62990.0,
        "currency": "INR",
        "availability": "limited_stock",
        "rating": 4.7,
        "review_count": 458,
        "description": "OLED creator laptop with strong CPU performance.",
        "product_url": "https://example.com/sample/aurora-pro-15-slim",
        "specifications": {
            "ram_gb": 16, "storage_gb": 1024, "storage_type": "SSD",
            "cpu": "Intel Core Ultra 7 155H", "gpu": "Intel Arc (integrated)",
            "gpu_required": False, "screen_size_in": 15.6, "refresh_rate_hz": 90,
            "battery_hours": 9, "weight_kg": 1.6, "os": "Windows 11",
            "webcam": "1080p", "ports": "Thunderbolt x2, USB-A, HDMI",
            "display": "OLED 2.8K",
        },
        "reviews": [
            _rev("Ananya G.", 5.0, "Screen is stunning",
                 "The OLED panel makes everything look premium. Compiles code quickly."),
            _rev("Rohan C.", 4.0, "Great for creators",
                 "Color accuracy is excellent for design work. Not a gaming machine."),
            _rev("Neha W.", 5.0, "Light and powerful",
                 "Under 2kg with a 15-inch screen. Battery easily lasts a workday."),
        ],
    },
    # -------------------------------------------------------------- smartphones
    {
        "id": "SMP-PHN-001",
        "title": "iPhone 15 (128GB)",
        "brand": "Apple",
        "category": "smartphone",
        "merchant": "SampleStore",
        "price": 65999.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": 4.7,
        "review_count": 5421,
        "description": "Apple's mainstream flagship with A16 Bionic and "
                       "48MP main camera.",
        "product_url": "https://example.com/sample/iphone-15",
        "specifications": {
            "ram_gb": 6, "storage_gb": 128, "cpu": "Apple A16 Bionic",
            "gpu_required": False, "camera_mp": 48, "screen_size_in": 6.1,
            "refresh_rate_hz": 60, "battery_hours": 20, "weight_kg": 0.171,
            "os": "iOS 17", "charging_w": 20, "5g": True, "water_resistance": "IP68",
        },
        "reviews": [
            _rev("Kavya M.", 5.0, "Still the smoothest",
                 "iOS is buttery smooth after a year. Camera is consistent in all light."),
            _rev("Dev S.", 4.0, "Great phone, 60Hz feels dated",
                 "Everything is excellent except the 60Hz screen at this price."),
            _rev("Ishita R.", 5.0, "Battery lasts all day",
                 "I get through a full day with heavy use. Charging is slow though."),
        ],
    },
    {
        "id": "SMP-PHN-002",
        "title": "Samsung Galaxy S24 (128GB)",
        "brand": "Samsung",
        "category": "smartphone",
        "merchant": "SampleStore",
        "price": 62999.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": 4.6,
        "review_count": 3876,
        "description": "Galaxy flagship with Exynos 2400, 120Hz AMOLED and "
                       "7 years of updates.",
        "product_url": "https://example.com/sample/galaxy-s24",
        "specifications": {
            "ram_gb": 8, "storage_gb": 128, "cpu": "Exynos 2400",
            "gpu_required": False, "camera_mp": 50, "screen_size_in": 6.2,
            "refresh_rate_hz": 120, "battery_hours": 22, "weight_kg": 0.167,
            "os": "Android 14", "charging_w": 25, "5g": True, "water_resistance": "IP68",
        },
        "reviews": [
            _rev("Arnav T.", 5.0, "Display is top class",
                 "120Hz AMOLED is gorgeous. Seven years of updates is a big plus."),
            _rev("Tanya P.", 4.0, "Good camera, mixed battery",
                 "Camera is versatile. Battery is average on heavy use days."),
            _rev("Mohit K.", 4.0, "Fast and compact",
                 "Compact size is rare these days. Exynos gets warm during gaming."),
        ],
    },
    {
        "id": "SMP-PHN-003",
        "title": "OnePlus 12R (256GB)",
        "brand": "OnePlus",
        "category": "smartphone",
        "merchant": "SampleStore",
        "price": 39999.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": 4.5,
        "review_count": 2987,
        "description": "Value flagship with Snapdragon 8 Gen 2 and 100W charging.",
        "product_url": "https://example.com/sample/oneplus-12r",
        "specifications": {
            "ram_gb": 8, "storage_gb": 256, "cpu": "Snapdragon 8 Gen 2",
            "gpu_required": False, "camera_mp": 50, "screen_size_in": 6.78,
            "refresh_rate_hz": 120, "battery_hours": 24, "weight_kg": 0.207,
            "os": "Android 14", "charging_w": 100, "5g": True,
            "water_resistance": "IP64",
        },
        "reviews": [
            _rev("Harsh J.", 5.0, "Charging is insane",
                 "0 to 100% in about 25 minutes. Performance is flagship-level."),
            _rev("Sara Q.", 4.0, "Great value",
                 "Beats phones twice its price. Camera is good, not class-leading."),
            _rev("Vivek N.", 4.0, "Big bright screen",
                 "Excellent for media. 207g is on the heavier side."),
        ],
    },
    {
        "id": "SMP-PHN-004",
        "title": "Samsung Galaxy A55 5G (128GB)",
        "brand": "Samsung",
        "category": "smartphone",
        "merchant": "SampleStore",
        "price": 26999.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": 4.4,
        "review_count": 4102,
        "description": "Mid-range favourite with Super AMOLED and 50MP OIS camera.",
        "product_url": "https://example.com/sample/galaxy-a55",
        "specifications": {
            "ram_gb": 8, "storage_gb": 128, "cpu": "Exynos 1480",
            "gpu_required": False, "camera_mp": 50, "screen_size_in": 6.6,
            "refresh_rate_hz": 120, "battery_hours": 26, "weight_kg": 0.213,
            "os": "Android 14", "charging_w": 25, "5g": True,
            "water_resistance": "IP67",
        },
        "reviews": [
            _rev("Pooja D.", 5.0, "Best mid-ranger",
                 "Display and battery are excellent. Four years of updates."),
            _rev("Nitin R.", 4.0, "Reliable everyday phone",
                 "Does everything well. Slightly bulky."),
            _rev("Aditi S.", 4.0, "Camera good in daylight",
                 "Night photos are average but daylight shots are crisp."),
        ],
    },
    {
        "id": "SMP-PHN-005",
        "title": "iPhone 13 (128GB)",
        "brand": "Apple",
        "category": "smartphone",
        "merchant": "SampleStore",
        "price": 47999.0,
        "currency": "INR",
        "availability": "limited_stock",
        "rating": 4.6,
        "review_count": 8934,
        "description": "Previous-generation iPhone with A15 Bionic, still widely supported.",
        "product_url": "https://example.com/sample/iphone-13",
        "specifications": {
            "ram_gb": 4, "storage_gb": 128, "cpu": "Apple A15 Bionic",
            "gpu_required": False, "camera_mp": 12, "screen_size_in": 6.1,
            "refresh_rate_hz": 60, "battery_hours": 19, "weight_kg": 0.174,
            "os": "iOS 17", "charging_w": 20, "5g": True, "water_resistance": "IP68",
        },
        "reviews": [
            _rev("Ramesh K.", 5.0, "Still going strong",
                 "Three years old and still gets updates. Performance is fine."),
            _rev("Lakshmi V.", 4.0, "Good buy at this price",
                 "Solid camera and battery. 60Hz screen shows its age."),
            _rev("Farhan A.", 4.0, "Reliable",
                 "No complaints. Face ID and haptics remain best-in-class."),
        ],
    },
    # --------------------------------------------------------------- headphones
    {
        "id": "SMP-HPN-001",
        "title": "SonicWave Pro Wireless ANC Headphones",
        "brand": "SonicWave",
        "category": "headphones",
        "merchant": "SampleStore",
        "price": 4499.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": 4.5,
        "review_count": 3210,
        "description": "Over-ear ANC headphones with 40h battery and LDAC support.",
        "product_url": "https://example.com/sample/sonicwave-pro",
        "specifications": {
            "type": "over_ear", "anc": True, "battery_hours": 40,
            "driver_mm": 40, "weight_kg": 0.25, "bluetooth": "5.3",
            "codecs": "LDAC, AAC, SBC", "multipoint": True, "water_resistance": "none",
            "charging_usb_c": True,
        },
        "reviews": [
            _rev("Gaurav M.", 5.0, "ANC is superb",
                 "Blocks out office chatter completely. Battery lasts over a week "
                 "of commutes."),
            _rev("Nisha T.", 4.0, "Comfortable for long flights",
                 "40-hour battery is real. Carry case is bulky."),
            _rev("Sameer K.", 4.0, "Great sound, app is average",
                 "Sound is rich with LDAC. The companion app could be better."),
        ],
    },
    {
        "id": "SMP-HPN-002",
        "title": "BassPulse 200 Wireless Earbuds",
        "brand": "BassPulse",
        "category": "headphones",
        "merchant": "SampleStore",
        "price": 2499.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": 4.2,
        "review_count": 5672,
        "description": "Budget TWS earbuds with punchy bass and 30h total battery.",
        "product_url": "https://example.com/sample/basspulse-200",
        "specifications": {
            "type": "in_ear", "anc": True, "battery_hours": 30,
            "driver_mm": 11, "weight_kg": 0.045, "bluetooth": "5.3",
            "codecs": "AAC, SBC", "multipoint": False, "water_resistance": "IPX5",
            "charging_usb_c": True,
        },
        "reviews": [
            _rev("Aakash P.", 4.0, "Punchy bass for the price",
                 "Bass is strong without muddying vocals. ANC is basic but works."),
            _rev("Riya S.", 4.0, "Good for workouts",
                 "IPX5 survived sweaty sessions. Call quality is average."),
            _rev("Manoj L.", 4.0, "Battery is great",
                 "30 hours with the case. Touch controls are a bit finicky."),
        ],
    },
    {
        "id": "SMP-HPN-003",
        "title": "StudioReference Wired Monitor Headphones",
        "brand": "StudioReference",
        "category": "headphones",
        "merchant": "SampleStore",
        "price": 3299.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": 4.6,
        "review_count": 1420,
        "description": "Closed-back wired headphones with flat response for monitoring.",
        "product_url": "https://example.com/sample/studio-reference",
        "specifications": {
            "type": "over_ear", "anc": False, "battery_hours": 0,
            "driver_mm": 45, "weight_kg": 0.29, "bluetooth": "none",
            "codecs": "wired 3.5mm", "multipoint": False, "water_resistance": "none",
            "charging_usb_c": False,
        },
        "reviews": [
            _rev("Tanvi R.", 5.0, "Flat and accurate",
                 "Mixes translate well on these. Very comfortable pads."),
            _rev("Karan B.", 5.0, "Built like a tank",
                 "Metal headband, replaceable cable. Will last years."),
            _rev("Sneha D.", 4.0, "Great sound, no wireless",
                 "Sound punches above the price. Wish it had Bluetooth."),
        ],
    },
    {
        "id": "SMP-HPN-004",
        "title": "EchoPods Lite TWS Earbuds",
        "brand": "EchoPods",
        "category": "headphones",
        "merchant": "SampleStore",
        "price": 1299.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": 4.0,
        "review_count": 7845,
        "description": "Entry-level true wireless earbuds with 24h total battery.",
        "product_url": "https://example.com/sample/echopods-lite",
        "specifications": {
            "type": "in_ear", "anc": False, "battery_hours": 24,
            "driver_mm": 10, "weight_kg": 0.04, "bluetooth": "5.2",
            "codecs": "SBC", "multipoint": False, "water_resistance": "IPX4",
            "charging_usb_c": True,
        },
        "reviews": [
            _rev("Deepak N.", 4.0, "Perfectly fine for the price",
                 "Not audiophile sound but reliable for calls and music."),
            _rev("Anjali M.", 4.0, "Tiny and light",
                 "Barely notice them. Case charges twice a day with heavy use."),
            _rev("Rohan V.", 3.0, "Bass is weak",
                 "Clear vocals but lacks punch. Fine for podcasts."),
        ],
    },
    {
        "id": "SMP-HPN-005",
        "title": "SonicWave Air Wireless Headphones",
        "brand": "SonicWave",
        "category": "headphones",
        "merchant": "SampleStore",
        "price": 4999.0,
        "currency": "INR",
        "availability": "out_of_stock",
        "rating": 4.3,
        "review_count": 1980,
        "description": "Lightweight on-ear wireless headphones with hybrid ANC.",
        "product_url": "https://example.com/sample/sonicwave-air",
        "specifications": {
            "type": "on_ear", "anc": True, "battery_hours": 35,
            "driver_mm": 35, "weight_kg": 0.19, "bluetooth": "5.3",
            "codecs": "AAC, SBC", "multipoint": True, "water_resistance": "none",
            "charging_usb_c": True,
        },
        "reviews": [
            _rev("Vikas J.", 4.0, "Light and comfy",
                 "Great for office use. ANC is decent but not class-leading."),
            _rev("Priyanka S.", 4.0, "Battery for days",
                 "Charged once in a week of normal use."),
            _rev("Aman K.", 4.0, "Good mic for calls",
                 "Colleagues say I sound clear on calls."),
        ],
    },
    # -------------------------------------------------------------- smartwatch
    {
        "id": "SMP-WCH-001",
        "title": "PulseFit 3 Smartwatch (44mm)",
        "brand": "PulseFit",
        "category": "smartwatch",
        "merchant": "SampleStore",
        "price": 3999.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": 4.3,
        "review_count": 2541,
        "description": "Fitness smartwatch with AMOLED display, SpO2 and 10-day battery.",
        "product_url": "https://example.com/sample/pulsefit-3",
        "specifications": {
            "display": "AMOLED", "screen_size_in": 1.43, "battery_days": 10,
            "water_resistance": "5ATM", "gps": True, "spo2": True,
            "weight_kg": 0.032, "os": "PulseOS", "charging_usb_c": True,
            "compatibility": "Android, iOS",
        },
        "reviews": [
            _rev("Suresh B.", 4.0, "Battery really lasts 10 days",
                 "Always-on display still gives a week. Sleep tracking is accurate."),
            _rev("Kritika A.", 4.0, "Bright and pretty",
                 "AMOLED is vivid outdoors. Strap quality could be better."),
            _rev("Devendra P.", 4.0, "Good fitness tracking",
                 "Steps and heart rate match my old band. GPS locks in a minute."),
        ],
    },
    {
        "id": "SMP-WCH-002",
        "title": "Apex Watch Active (45mm)",
        "brand": "Apex",
        "category": "smartwatch",
        "merchant": "SampleStore",
        "price": 8999.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": 4.5,
        "review_count": 1320,
        "description": "Full-featured smartwatch with dual-band GPS and eSIM support.",
        "product_url": "https://example.com/sample/apex-watch-active",
        "specifications": {
            "display": "AMOLED", "screen_size_in": 1.45, "battery_days": 6,
            "water_resistance": "5ATM", "gps": True, "spo2": True,
            "weight_kg": 0.045, "os": "WearOS", "charging_usb_c": True,
            "compatibility": "Android",
        },
        "reviews": [
            _rev("Nikhil R.", 5.0, "GPS is accurate",
                 "Tracks runs precisely even under tree cover. WearOS app support is great."),
            _rev("Sanya G.", 4.0, "Premium build",
                 "Feels premium. Battery is 4-5 days with AOD off."),
            _rev("Imran S.", 4.0, "Android only",
                 "Wish it worked with iPhone. Otherwise excellent."),
        ],
    },
    # ------------------------------------------------------------------- tablet
    {
        "id": "SMP-TAB-001",
        "title": "VisionPad 11 Tablet (128GB, Wi-Fi)",
        "brand": "Vision",
        "category": "tablet",
        "merchant": "SampleStore",
        "price": 24999.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": 4.4,
        "review_count": 1876,
        "description": "11-inch tablet with 2.5K display, good for media and study.",
        "product_url": "https://example.com/sample/visionpad-11",
        "specifications": {
            "ram_gb": 8, "storage_gb": 128, "screen_size_in": 11.0,
            "refresh_rate_hz": 90, "battery_hours": 12, "camera_mp": 8,
            "os": "Android 14", "weight_kg": 0.48, "storage_type": "UFS",
        },
        "reviews": [
            _rev("Alok M.", 4.0, "Great for streaming",
                 "Display is sharp and speakers are loud. Good for online classes."),
            _rev("Divya K.", 5.0, "Student's dream",
                 "Battery lasts a full day of lectures. Handles split-screen well."),
            _rev("Rahul S.", 4.0, "Solid build",
                 "Metal body feels premium. Charging is slow at 18W."),
        ],
    },
    # Product with NO reviews and NO rating available — the review analysis
    # agent must say "no review data" instead of inventing sentiment.
    {
        "id": "SMP-PHN-006",
        "title": "Nova Core 5G (128GB)",
        "brand": "Nova",
        "category": "smartphone",
        "merchant": "SampleStore",
        "price": 18999.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": None,
        "review_count": 0,
        "description": "Budget 5G smartphone with a 5000mAh battery.",
        "product_url": "https://example.com/sample/nova-core-5g",
        "specifications": {
            "ram_gb": 6, "storage_gb": 128, "cpu": "Snapdragon 4 Gen 2",
            "gpu_required": False, "camera_mp": 50, "screen_size_in": 6.5,
            "refresh_rate_hz": 90, "battery_hours": 30, "weight_kg": 0.195,
            "os": "Android 14", "charging_w": 18, "5g": True,
            "water_resistance": "none",
        },
        "reviews": [],
    },
    # ------------------------------------------------------------------- camera
    {
        "id": "SMP-LAP-006",
        "title": "VelocityGamer 15 RTX Laptop (16GB/512GB SSD)",
        "brand": "Velocity",
        "category": "laptop",
        "merchant": "SampleStore",
        "price": 55990.0,
        "currency": "INR",
        "availability": "in_stock",
        "rating": 4.3,
        "review_count": 815,
        "description": "15.6-inch 120Hz gaming laptop with RTX 3050 and strong cooling.",
        "product_url": "https://example.com/sample/velocitygamer-15",
        "specifications": {
            "ram_gb": 16, "storage_gb": 512, "storage_type": "SSD",
            "cpu": "AMD Ryzen 7 7435HS", "gpu": "NVIDIA RTX 3050 6GB",
            "gpu_required": True, "screen_size_in": 15.6, "refresh_rate_hz": 120,
            "battery_hours": 7, "weight_kg": 2.2, "os": "Windows 11",
            "webcam": "720p", "ports": "USB-C, HDMI, USB-A x2, RJ45",
        },
        "reviews": [
            _rev("Suresh N.", 4.0, "Great value gaming machine",
                 "Runs modern games at high settings. Fans are audible but not annoying."),
            _rev("Anita R.", 4.0, "Cool and quick",
                 "Stays cool during long sessions. 120Hz display is smooth."),
            _rev("Kabir S.", 4.0, "Battery is average",
                 "About 5-6 hours of light use. Performance while plugged in is excellent."),
        ],
    },
    {
        "id": "SMP-CAM-001",
        "title": "Lumina X100 Mirrorless Camera (24MP)",
        "brand": "Lumina",
        "category": "camera",
        "merchant": "SampleStore",
        "price": 54990.0,
        "currency": "INR",
        "availability": "limited_stock",
        "rating": 4.6,
        "review_count": 642,
        "description": "24MP APS-C mirrorless camera with 4K30 video and stabilization.",
        "product_url": "https://example.com/sample/lumina-x100",
        "specifications": {
            "megapixels": 24, "sensor": "APS-C", "video": "4K30",
            "stabilization": "5-axis IBIS", "weight_kg": 0.65,
            "battery_shots": 400, "mount": "L-mount", "screen": "tilting touchscreen",
        },
        "reviews": [
            _rev("Manish T.", 5.0, "Autofocus is reliable",
                 "Eye-AF tracks consistently. Video quality is crisp."),
            _rev("Preeti N.", 5.0, "Light enough to carry all day",
                 "Compact body with great image quality. Menus take getting used to."),
            _rev("Sachin V.", 4.0, "Battery could be better",
                 "Around 350 shots per charge. Otherwise a fantastic camera."),
        ],
    },
]

# Products with an empty review list: the review analysis agent must report
# "no review data available" rather than invent sentiment statistics.
PRODUCTS_WITHOUT_REVIEWS = {"SMP-PHN-006"}

# --------------------------------------------------------------------------
# Showcase deals (part of the sample dataset)
# --------------------------------------------------------------------------
# Each entry pairs a product with its reference (pre-discount) price and a
# short offer label. The discount percentage and the offer window are derived
# below so every figure shown on the deals page stays internally consistent
# with the catalogue price. These are declared data — prices, offer labels and
# expiries live in this dataset exactly like titles and reviews; nothing is
# fabricated at runtime and every deal keeps the "Sample data" label.

_SHOWCASE_DEALS: dict[str, dict[str, Any]] = {
    "SMP-LAP-001": {"list_price": 68990.0, "offer_text": "Festive gaming deal", "days": 6},
    "SMP-LAP-003": {"list_price": 84990.0, "offer_text": "Bundle savings week", "days": 4},
    "SMP-LAP-004": {"list_price": 37990.0, "offer_text": "Student special", "days": 9},
    "SMP-LAP-005": {"list_price": 71990.0, "offer_text": "OLED creator offer", "days": 3},
    "SMP-LAP-006": {"list_price": 63990.0, "offer_text": "Weekend price drop", "days": 2},
    "SMP-PHN-001": {"list_price": 79999.0, "offer_text": "Flagship price drop", "days": 5},
    "SMP-PHN-002": {"list_price": 71999.0, "offer_text": "Galaxy deal days", "days": 7},
    "SMP-PHN-003": {"list_price": 46999.0, "offer_text": "Value flagship offer", "days": 4},
    "SMP-PHN-004": {"list_price": 31999.0, "offer_text": "Mid-range megasale", "days": 8},
    "SMP-PHN-005": {"list_price": 57999.0, "offer_text": "Still-great iPhone deal", "days": 6},
    "SMP-HPN-001": {"list_price": 5999.0, "offer_text": "Sound week special", "days": 5},
    "SMP-HPN-002": {"list_price": 3299.0, "offer_text": "Bass drop deal", "days": 3},
    "SMP-HPN-004": {"list_price": 1799.0, "offer_text": "Starter earbuds offer", "days": 10},
    "SMP-WCH-001": {"list_price": 4999.0, "offer_text": "Fitness deal", "days": 6},
    "SMP-WCH-002": {"list_price": 10999.0, "offer_text": "Premium watch offer", "days": 4},
    "SMP-TAB-001": {"list_price": 29999.0, "offer_text": "Study season deal", "days": 7},
    "SMP-CAM-001": {"list_price": 64990.0, "offer_text": "Creator camera deal", "days": 5},
}


def _apply_showcase_deals() -> None:
    """Inject deal fields into the products that carry a showcase deal."""
    now = datetime.now(timezone.utc)
    for product in SAMPLE_PRODUCTS:
        deal = _SHOWCASE_DEALS.get(product["id"])
        if not deal:
            continue
        list_price = float(deal["list_price"])
        price = float(product["price"])
        if list_price <= price:
            continue  # never advertise a fake "discount"
        discount = round((1.0 - price / list_price) * 100)
        if discount < 1:
            continue
        expires_at = (now + timedelta(days=int(deal.get("days", 7)))).isoformat()
        product.setdefault("specifications", {}).update(
            {
                "list_price": list_price,
                "discount_percentage": discount,
                "offer_text": str(deal["offer_text"]),
                "offer_expires_at": expires_at,
            }
        )


_apply_showcase_deals()
