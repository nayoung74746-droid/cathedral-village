"""Public release identity shared by the native and engine-neutral catalogs."""

VERSION = "1.0.0"
ART_LICENSE = "CC0-1.0"
CODE_LICENSE = "MIT"
CONTRIBUTORS = "PixelFoundry contributors"
PACKAGE_DOCUMENTS = ("LICENSE", "LICENSES/CC0-1.0.txt", "LICENSES/MIT.txt", "README.md")


def rights():
    return dict(version=VERSION, licenseStatus=ART_LICENSE, codeLicense=CODE_LICENSE,
                rightsHolder=CONTRIBUTORS)
