"""
Seed 6 initial compatibility rules into the database.
Run once: python -m tasks.seed_rules  (from backend/ directory)
"""
import asyncio

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from config import settings
from models.compatibility_rule import CompatibilityRule

# Category IDs from the real DB:
#   3  = Procesadores
#   5  = Placas madre
#   7  = Ram
#   9  = Fuentes de poder
#  12  = Cooler CPU
#  39  = Unidades de Estado Solido (SSD)

RULES = [
    {
        "rule_code": "CPU_MB_SOCKET",
        "source_cat": 3,
        "target_cat": 5,
        "source_field": "socket_unicode",
        "target_field": "chipset_northbridge_family_socket_unicode",
        "match_type": "exact",
        "description": "El socket del procesador debe coincidir con el socket de la placa madre",
        "priority": 100,
    },
    {
        "rule_code": "MB_RAM_TYPE",
        "source_cat": 5,
        "target_cat": 7,
        "source_field": "memory_slots_mtype_itype_type_unicode",
        "target_field": "bus_bus_bus_type_unicode",
        "match_type": "exact",
        "description": "El tipo de RAM (DDR4/DDR5) debe ser compatible con la placa madre",
        "priority": 90,
    },
    {
        "rule_code": "CPU_COOLER_SOCKET",
        "source_cat": 3,
        "target_cat": 12,
        "source_field": "socket_unicode",
        "target_field": "socket_unicode",
        "match_type": "exact",
        "description": "El cooler debe ser compatible con el socket del procesador",
        "priority": 80,
    },
    {
        "rule_code": "MB_FORMAT_CASE",
        "source_cat": 5,
        "target_cat": 10,
        "source_field": "format_format_unicode",
        "target_field": "motherboard_format_unicode",
        "match_type": "contains",
        "description": "El formato de la placa madre debe caber en el gabinete",
        "priority": 70,
    },
    {
        "rule_code": "PSU_WATTAGE",
        "source_cat": 2,
        "target_cat": 9,
        "source_field": "tdp_unicode",
        "target_field": "power_unicode",
        "match_type": "exact",
        "description": "La fuente de poder debe tener wattaje suficiente para la GPU",
        "priority": 60,
    },
    {
        "rule_code": "MB_M2_INTERFACE",
        "source_cat": 5,
        "target_cat": 39,
        "source_field": "storage_ports",
        "target_field": "bus_unicode",
        "match_type": "contains",
        "description": "La placa madre debe tener slot M.2 compatible con el SSD",
        "priority": 50,
    },
]


async def seed(session: AsyncSession) -> None:
    created = 0
    skipped = 0
    for rule_data in RULES:
        existing = await session.execute(
            select(CompatibilityRule).where(CompatibilityRule.rule_code == rule_data["rule_code"])
        )
        if existing.scalar_one_or_none() is not None:
            skipped += 1
            continue

        rule = CompatibilityRule(
            rule_code=rule_data["rule_code"],
            source_cat=rule_data["source_cat"],
            target_cat=rule_data["target_cat"],
            source_field=rule_data["source_field"],
            target_field=rule_data["target_field"],
            match_type=rule_data["match_type"],
            description=rule_data["description"],
            is_active=True,
            priority=rule_data["priority"],
        )
        session.add(rule)
        created += 1

    await session.commit()
    print(f"Seed complete: {created} created, {skipped} already existed.")


async def main() -> None:
    engine = create_async_engine(settings.database_url, echo=False)
    factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with factory() as session:
        await seed(session)
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
