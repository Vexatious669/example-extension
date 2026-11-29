import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from zipfile import ZipFile

spec = importlib.util.spec_from_file_location("packaging", Path(__file__).with_name("package-providers.py"))
packaging = importlib.util.module_from_spec(spec)
spec.loader.exec_module(packaging)


class PackagingTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.manifest = self.root / "providers.json"
        self.entries = [{"provider": "alpha", "branch": "feat/provider-alpha"}, {"provider": "beta", "branch": "feat/provider-beta"}]
        self.manifest.write_text(json.dumps(self.entries), encoding="utf-8")
        self.staging, self.output = self.root / "staging", self.root / "dist"
        for entry in self.entries:
            file = self.staging / (entry["provider"] + ".wasm")
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_bytes(b"\x00asm\x0d\x00\x01\x00fixture")

    def test_flat_zip_and_raw_files(self):
        packaging.package(self.manifest, self.staging, self.output)
        self.assertEqual({file.name for file in self.output.iterdir()}, {"alpha.wasm", "beta.wasm", "all-providers.zip"})
        with ZipFile(self.output / "all-providers.zip") as archive:
            self.assertEqual(archive.namelist(), ["alpha.wasm", "beta.wasm"])
            self.assertIsNone(archive.testzip())
            self.assertEqual(archive.read("alpha.wasm"), (self.output / "alpha.wasm").read_bytes())

    def test_missing_provider_fails(self):
        (self.staging / "beta.wasm").unlink()
        with self.assertRaisesRegex(ValueError, "missing="):
            packaging.package(self.manifest, self.staging, self.output)

    def test_rust_duplicates_fail(self):
        (self.staging / "alpha-rust.wasm").write_bytes(b"duplicate")
        with self.assertRaisesRegex(ValueError, "extra="):
            packaging.package(self.manifest, self.staging, self.output)

    def test_core_wasm_is_not_a_component(self):
        (self.staging / "alpha.wasm").write_bytes(b"\x00asm\x01\x00\x00\x00")
        with self.assertRaisesRegex(ValueError, "invalid component"):
            packaging.package(self.manifest, self.staging, self.output)

    def test_duplicate_identity_fails(self):
        self.manifest.write_text(json.dumps(self.entries + self.entries[:1]), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "duplicate"):
            packaging.providers(self.manifest)

    def test_unsafe_name_fails(self):
        self.entries[0]["provider"] = "../alpha"
        self.manifest.write_text(json.dumps(self.entries), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "unsafe"):
            packaging.providers(self.manifest)

    def test_main_alias_fails(self):
        self.entries[0]["branch"] = "main"
        self.manifest.write_text(json.dumps(self.entries), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "invalid provider branch"):
            packaging.providers(self.manifest)

    def test_stale_output_fails(self):
        self.output.mkdir()
        (self.output / "old.wasm").touch()
        with self.assertRaisesRegex(ValueError, "must be empty"):
            packaging.package(self.manifest, self.staging, self.output)

    def test_pins_branch_shas(self):
        with patch.object(packaging.subprocess, "check_output", return_value="a" * 40 + "\n") as git:
            result = packaging.matrix(self.manifest)
        self.assertEqual(len(result["include"]), 2)
        self.assertEqual(result["include"][0]["sha"], "a" * 40)
        self.assertIn("refs/remotes/origin/feat/provider-alpha^{commit}", git.call_args_list[0].args[0])

    def test_accepts_resolved_matrix(self):
        self.manifest.write_text(json.dumps({"include": self.entries}), encoding="utf-8")
        packaging.package(self.manifest, self.staging, self.output)
        self.assertTrue((self.output / "all-providers.zip").exists())


if __name__ == "__main__":
    unittest.main()
