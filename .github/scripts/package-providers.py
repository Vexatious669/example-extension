import argparse
import json
import re
import shutil
import subprocess
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


def providers(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    entries = data["include"] if isinstance(data, dict) else data
    if not isinstance(entries, list) or not entries:
        raise ValueError("provider manifest must be a nonempty list")
    names, branches = set(), set()
    for entry in entries:
        name, branch = entry["provider"], entry["branch"]
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", name):
            raise ValueError(f"unsafe provider name: {name}")
        if name in names or branch in branches:
            raise ValueError(f"duplicate provider or branch: {name}")
        if branch == "main" or branch.startswith("-") or any(char.isspace() for char in branch):
            raise ValueError(f"invalid provider branch: {branch}")
        names.add(name)
        branches.add(branch)
    return sorted(entries, key=lambda entry: entry["provider"])


def matrix(manifest):
    entries = providers(manifest)
    for entry in entries:
        entry["sha"] = subprocess.check_output(
            ["git", "rev-parse", "--verify", f"refs/remotes/origin/{entry['branch']}^{{commit}}"],
            text=True,
        ).strip()
    return {"include": entries}


def package(manifest, staging, output):
    entries = providers(manifest)
    staging, output = Path(staging), Path(output)
    expected = {f"{entry['provider']}.wasm" for entry in entries}
    actual = {file.relative_to(staging).as_posix() for file in staging.rglob("*") if file.is_file()}
    if actual != expected:
        raise ValueError(f"unexpected staged files; missing={expected - actual}; extra={actual - expected}")
    if output.exists() and any(output.iterdir()):
        raise ValueError("output directory must be empty")
    for name in sorted(expected):
        file = staging / name
        if file.is_symlink() or file.read_bytes()[:8] != b"\x00asm\x0d\x00\x01\x00":
            raise ValueError(f"invalid component: {name}")
    output.mkdir(parents=True, exist_ok=True)
    for name in sorted(expected):
        shutil.copyfile(staging / name, output / Path(name).name)
    with ZipFile(output / "all-providers.zip", "w", compression=ZIP_DEFLATED, compresslevel=6) as archive:
        for file in sorted(output.glob("*.wasm")):
            item = ZipInfo(file.name, date_time=(2020, 1, 1, 0, 0, 0))
            item.compress_type = ZIP_DEFLATED
            item.external_attr = 0o100644 << 16
            archive.writestr(item, file.read_bytes(), compresslevel=6)
    print(f"packaged {len(entries)} unique components and all-providers.zip")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["matrix", "package"])
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--staging")
    parser.add_argument("--output")
    args = parser.parse_args()
    if args.command == "matrix":
        print("matrix=" + json.dumps(matrix(args.manifest), separators=(",", ":")))
    else:
        if not args.staging or not args.output:
            parser.error("package requires --staging and --output")
        package(args.manifest, args.staging, args.output)


if __name__ == "__main__":
    main()
