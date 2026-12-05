#!/usr/bin/env python3
"""
ReLeaf — 10-Year Oakville Sustainability & Municipal ROI Analyzer
Built for Hack the Ridge 2026 (Introduction to Python Workshop Implementation).

Takes a `design.json` file exported from the ReLeaf web app (or runs in
interactive terminal mode) and computes a 10-year municipal financial &
environmental projection, writing a ready-to-submit Markdown proposal report
aligned with Halton Environmental Network (HEN) and the Town of Oakville.

Usage:
    python3 python_tools/proposal_analyzer.py python_tools/sample_irhs_design.json
    python3 python_tools/proposal_analyzer.py   # interactive terminal mode
"""

from __future__ import annotations

import json
import sys
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from typing import Any

# Average number of heavy (~25 mm) rainstorms per year in Southern Ontario / Halton
HEAVY_STORMS_PER_YEAR = 18
# Average passenger vehicle annual tailpipe emissions in Canada (~4,600 kg CO2/yr)
KG_CO2_PER_CAR_PER_YEAR = 4_600
# Assumed modest 2% annual inflation on avoided municipal energy & stormwater costs
ANNUAL_SAVINGS_ESCALATION = 0.02
# Annual routine maintenance allowance as a share of capital cost (2.5%/yr)
ANNUAL_MAINTENANCE_RATE = 0.025


@dataclass
class YearlyProjection:
    year: int
    annual_savings_cad: float
    maintenance_cad: float
    net_annual_cad: float
    cumulative_net_cad: float
    cumulative_co2_tonnes: float
    cumulative_stormwater_liters: int


@dataclass
class TenYearReport:
    location_name: str
    location_address: str
    capital_cost_cad: float
    ten_year_gross_savings_cad: float
    ten_year_maintenance_cad: float
    ten_year_net_position_cad: float
    break_even_year: int | None
    ten_year_co2_tonnes: float
    equivalent_cars_removed: float
    ten_year_stormwater_liters: int
    recommended_grant: str
    canopy_before_pct: float
    canopy_after_pct: float
    yearly_rows: list[YearlyProjection]


def match_oakville_grant(capital_cost_cad: float) -> str:
    """Matches an estimated CAD capital budget to the best local Oakville / HEN program."""
    if capital_cost_cad <= 15_000:
        return "HEN Generation Green Youth School Grant (up to $15,000 CAD)"
    if capital_cost_cad <= 55_000:
        return "HEN OakvilleReady ORCCA Community Climate Action Grant (up to $55,000 CAD)"
    return "Town of Oakville Capital Streetscape & Climate Adaptation Program"


def compute_ten_year_projection(design: dict[str, Any]) -> TenYearReport:
    """Computes a 10-year cumulative climate and municipal cashflow projection."""
    location = design.get("location", {})
    summary = design.get("summary", {})

    capital_cost = float(summary.get("totalCostCad", 0))
    base_annual_savings = float(summary.get("annualSavingsCad", 0))
    annual_co2_kg = float(summary.get("co2KgPerYear", 0))
    stormwater_per_storm = int(summary.get("stormwaterLitersPerStorm", 0))

    cumulative_net = -capital_cost
    gross_savings_total = 0.0
    maintenance_total = 0.0
    break_even_year: int | None = None
    yearly_rows: list[YearlyProjection] = []

    for year in range(1, 11):
        savings_this_year = base_annual_savings * ((1 + ANNUAL_SAVINGS_ESCALATION) ** (year - 1))
        maintenance_this_year = capital_cost * ANNUAL_MAINTENANCE_RATE
        net_this_year = savings_this_year - maintenance_this_year
        cumulative_net += net_this_year

        gross_savings_total += savings_this_year
        maintenance_total += maintenance_this_year

        if break_even_year is None and cumulative_net >= 0 and capital_cost > 0:
            break_even_year = year

        yearly_rows.append(
            YearlyProjection(
                year=year,
                annual_savings_cad=round(savings_this_year, 2),
                maintenance_cad=round(maintenance_this_year, 2),
                net_annual_cad=round(net_this_year, 2),
                cumulative_net_cad=round(cumulative_net, 2),
                cumulative_co2_tonnes=round((annual_co2_kg * year) / 1000.0, 2),
                cumulative_stormwater_liters=stormwater_per_storm * HEAVY_STORMS_PER_YEAR * year,
            )
        )

    ten_year_co2_tonnes = round((annual_co2_kg * 10) / 1000.0, 2)
    equiv_cars = round((annual_co2_kg * 10) / KG_CO2_PER_CAR_PER_YEAR, 1)
    ten_year_stormwater = stormwater_per_storm * HEAVY_STORMS_PER_YEAR * 10

    return TenYearReport(
        location_name=str(location.get("name", "Oakville Site")),
        location_address=str(location.get("address", "Oakville, ON")),
        capital_cost_cad=round(capital_cost, 2),
        ten_year_gross_savings_cad=round(gross_savings_total, 2),
        ten_year_maintenance_cad=round(maintenance_total, 2),
        ten_year_net_position_cad=round(cumulative_net, 2),
        break_even_year=break_even_year,
        ten_year_co2_tonnes=ten_year_co2_tonnes,
        equivalent_cars_removed=equiv_cars,
        ten_year_stormwater_liters=ten_year_stormwater,
        recommended_grant=match_oakville_grant(capital_cost),
        canopy_before_pct=float(summary.get("baselineCanopyPct", 0)),
        canopy_after_pct=float(summary.get("projectedCanopyPct", 0)),
        yearly_rows=yearly_rows,
    )


def render_markdown_report(report: TenYearReport) -> str:
    """Formats a 10-year projection into a clean grant-ready Markdown brief."""
    break_even_label = (
        f"Year {report.break_even_year}"
        if report.break_even_year is not None
        else "Beyond Year 10 (long-term civic infrastructure asset)"
    )

    lines = [
        f"# ReLeaf 10-Year Civic Sustainability Projection — {report.location_name}",
        "",
        f"- **Site Address:** {report.location_address}",
        f"- **Generated On:** {date.today().isoformat()}",
        f"- **Recommended Funding Program:** {report.recommended_grant}",
        f"- **Oakville 40% Canopy Alignment (2057 Goal):** {report.canopy_before_pct:.1f}% → **{report.canopy_after_pct:.1f}%**",
        "",
        "## 10-Year Headline Summary",
        "",
        "| Metric | 10-Year Projected Total |",
        "| :--- | ---: |",
        f"| Initial Capital Cost | ${report.capital_cost_cad:,.0f} CAD |",
        f"| Gross Municipal & Community Savings | ${report.ten_year_gross_savings_cad:,.0f} CAD |",
        f"| Routine Maintenance Allowance (2.5%/yr) | ${report.ten_year_maintenance_cad:,.0f} CAD |",
        f"| Net 10-Year Financial Position | ${report.ten_year_net_position_cad:,.0f} CAD |",
        f"| Estimated Break-Even | {break_even_label} |",
        f"| Cumulative CO₂ Reduced | {report.ten_year_co2_tonnes:,.2f} tonnes (~{report.equivalent_cars_removed} car-years off QEW) |",
        f"| Cumulative Stormwater Diverted ({HEAVY_STORMS_PER_YEAR} storms/yr) | {report.ten_year_stormwater_liters:,} L |",
        "",
        "## Year-by-Year Financial & Climate Cashflow",
        "",
        "| Year | Savings (CAD) | Maintenance (CAD) | Net Annual (CAD) | Cumulative Net (CAD) | Cumulative CO₂ (t) |",
        "| :---: | ---: | ---: | ---: | ---: | ---: |",
    ]

    for row in report.yearly_rows:
        lines.append(
            f"| {row.year} | ${row.annual_savings_cad:,.0f} | ${row.maintenance_cad:,.0f} | "
            f"${row.net_annual_cad:,.0f} | ${row.cumulative_net_cad:,.0f} | {row.cumulative_co2_tonnes:.2f} |"
        )

    lines.extend(
        [
            "",
            "---",
            "*Generated by ReLeaf (`python_tools/proposal_analyzer.py`) — Hack the Ridge 2026.*",
        ]
    )
    return "\n".join(lines)


def run_interactive_cli() -> None:
    """Interactive mode inspired by Hack the Ridge's Intro to Python workshop."""
    print("=== ReLeaf Interactive Oakville Sustainability Estimator ===")
    site_name = input("Oakville site name [Iroquois Ridge HS]: ").strip() or "Iroquois Ridge HS"
    trees_sqm = float(input("Native canopy trees area (m²) [600]: ").strip() or "600")
    rain_sqm = float(input("Depave rain garden area (m²) [200]: ").strip() or "200")
    bike_m = float(input("Protected bike lane length (m) [150]: ").strip() or "150")

    capital_cost = trees_sqm * 32 + rain_sqm * 155 + bike_m * 125
    annual_savings = trees_sqm * 6.5 + rain_sqm * 22 + bike_m * 19
    co2_kg = trees_sqm * 1.8 + rain_sqm * 0.65 + bike_m * 4.5
    stormwater_l = int(trees_sqm * 22 + rain_sqm * 85)

    synthetic_design = {
        "location": {"name": site_name, "address": "Oakville, ON"},
        "summary": {
            "totalCostCad": capital_cost,
            "annualSavingsCad": annual_savings,
            "co2KgPerYear": co2_kg,
            "stormwaterLitersPerStorm": stormwater_l,
            "baselineCanopyPct": 19.0,
            "projectedCanopyPct": round(19.0 + (trees_sqm / 28_000) * 100, 1),
        },
    }

    report = compute_ten_year_projection(synthetic_design)
    print("\n" + render_markdown_report(report))


def main(argv: list[str]) -> int:
    if len(argv) < 2:
        run_interactive_cli()
        return 0

    input_path = Path(argv[1])
    if not input_path.exists():
        print(f"Error: file not found: {input_path}", file=sys.stderr)
        return 1

    design = json.loads(input_path.read_text(encoding="utf-8"))
    report = compute_ten_year_projection(design)
    markdown = render_markdown_report(report)

    output_path = Path(argv[2]) if len(argv) >= 3 else Path("OakvilleReady_Proposal_Report.md")
    output_path.write_text(markdown, encoding="utf-8")

    print(f"ReLeaf 10-Year Analysis Complete for: {report.location_name}")
    print(f"  Capital Cost:       ${report.capital_cost_cad:,.0f} CAD")
    print(f"  10-Yr Gross Savings:${report.ten_year_gross_savings_cad:,.0f} CAD")
    print(f"  10-Yr CO2 Reduced:  {report.ten_year_co2_tonnes:.2f} tonnes (~{report.equivalent_cars_removed} car-years)")
    print(f"  10-Yr Stormwater:   {report.ten_year_stormwater_liters:,} L")
    print(f"  Recommended Grant:  {report.recommended_grant}")
    print(f"  Saved Markdown to:  {output_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
