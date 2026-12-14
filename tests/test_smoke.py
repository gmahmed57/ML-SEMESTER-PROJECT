"""Phase 0 baseline smoke tests."""

from text_core import __version__


def test_version_defined() -> None:
    assert __version__ == "0.1.0"
