"""Package the full current project without secrets or disposable build state."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import hashlib

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "handoff" / "montys-burger-complete.zip"
PREFIX = "montys-burger-complete"
EXCLUDED_ROOTS = {
    "node_modules", ".git", ".local", ".agents", ".cache", ".config",
    ".upm", "dist", "handoff",
}
EXCLUDED_VIDEO_DIRS = {"temp", "recordings"}
SECRET_NAMES = {".npmrc", ".pypirc", "credentials.json", "service-account.json", "id_rsa", "id_ed25519"}


def include(path: Path) -> bool:
    relative = path.relative_to(ROOT)
    if relative.parts[0] in EXCLUDED_ROOTS or path.is_symlink():
        return False
    if "node_modules" in relative.parts or "__pycache__" in relative.parts:
        return False
    if relative.parts[0] == "video-showcase" and any(part in EXCLUDED_VIDEO_DIRS for part in relative.parts[1:-1]):
        return False
    name = path.name.lower()
    if name.startswith(".env") or name in SECRET_NAMES:
        return False
    if path.suffix.lower() in {".zip", ".pem", ".key", ".p12", ".pfx", ".pyc"}:
        return False
    return path.is_file()


def main() -> None:
    files = []
    # Prune excluded roots before recursion; never traverse installed/private files.
    for entry in sorted(ROOT.iterdir()):
        if entry.name in EXCLUDED_ROOTS or entry.is_symlink():
            continue
        if entry.is_file():
            if include(entry):
                files.append(entry)
        elif entry.is_dir():
            files.extend(path for path in sorted(entry.rglob("*")) if include(path))
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(OUTPUT, "w", compression=ZIP_DEFLATED, compresslevel=6) as archive:
        for path in files:
            archive.write(path, f"{PREFIX}/{path.relative_to(ROOT).as_posix()}")
        archive.writestr(f"{PREFIX}/FILE_LIST.txt", "\n".join(path.relative_to(ROOT).as_posix() for path in files) + "\n")
    with ZipFile(OUTPUT) as archive:
        failed = archive.testzip()
        if failed:
            raise RuntimeError(f"ZIP integrity failed: {failed}")
        names = archive.namelist()
        required = [
            "package.json", "package-lock.json", "vite.config.ts", ".replit",
            "AGENT_HANDOFF.md", "src/pages/Home.tsx", "src/pages/Dashboard.tsx",
            "src/components/dashboard/OwnerGraphAnalysis.tsx",
            "src/dashboard-analysis.test.ts", "scripts/verify-mobile-dashboard.mjs",
            "src/invoices.ts", "src/invoice-pdf.ts", "src/invoices.test.ts",
            "src/components/invoices/InvoiceHistoryTable.tsx",
            "src/components/invoices/InvoicePreviewDialog.tsx",
            "src/components/invoices/InvoiceSettingsForm.tsx",
        ]
        for name in required:
            if f"{PREFIX}/{name}" not in names:
                raise RuntimeError(f"Missing handoff file: {name}")
    checksum = hashlib.file_digest(OUTPUT.open("rb"), "sha256").hexdigest()
    OUTPUT.with_suffix(".zip.sha256").write_text(f"{checksum}  {OUTPUT.name}\n")
    print(f"Created {OUTPUT.relative_to(ROOT)}")
    print(f"{len(names)} files; {OUTPUT.stat().st_size / 1024 / 1024:.1f} MiB; integrity OK")
    print(f"SHA-256: {checksum}")


if __name__ == "__main__":
    main()