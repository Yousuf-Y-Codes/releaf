import json
import tempfile
import unittest
from pathlib import Path

from python_tools.proposal_analyzer import (
    compute_ten_year_projection,
    main,
    match_oakville_grant,
    render_markdown_report,
)


class TestProposalAnalyzer(unittest.TestCase):
    def setUp(self) -> None:
        sample_path = Path(__file__).parent / "sample_irhs_design.json"
        self.sample_design = json.loads(sample_path.read_text(encoding="utf-8"))

    def test_ten_year_projection_math(self) -> None:
        report = compute_ten_year_projection(self.sample_design)
        self.assertEqual(report.location_name, "Iroquois Ridge HS & Glenashton Dr")
        self.assertEqual(len(report.yearly_rows), 10)
        self.assertGreater(report.ten_year_gross_savings_cad, report.capital_cost_cad)
        self.assertIsNotNone(report.break_even_year)
        self.assertLessEqual(report.break_even_year, 10)
        self.assertAlmostEqual(report.ten_year_co2_tonnes, 34.2, places=1)
        self.assertGreater(report.ten_year_stormwater_liters, 9_000_000)

    def test_grant_matching_tiers(self) -> None:
        self.assertIn("Generation Green", match_oakville_grant(12_000))
        self.assertIn("ORCCA", match_oakville_grant(45_000))
        self.assertIn("Town of Oakville", match_oakville_grant(180_000))

    def test_markdown_report_contains_key_sections(self) -> None:
        report = compute_ten_year_projection(self.sample_design)
        md = render_markdown_report(report)
        self.assertIn("10-Year Headline Summary", md)
        self.assertIn("Year-by-Year Financial & Climate Cashflow", md)
        self.assertIn("Iroquois Ridge HS & Glenashton Dr", md)

    def test_cli_generates_markdown_file(self) -> None:
        sample_path = Path(__file__).parent / "sample_irhs_design.json"
        with tempfile.TemporaryDirectory() as tmp:
            out_file = Path(tmp) / "report.md"
            exit_code = main(["proposal_analyzer.py", str(sample_path), str(out_file)])
            self.assertEqual(exit_code, 0)
            self.assertTrue(out_file.exists())
            content = out_file.read_text(encoding="utf-8")
            self.assertIn("ReLeaf 10-Year Civic Sustainability Projection", content)


if __name__ == "__main__":
    unittest.main()
