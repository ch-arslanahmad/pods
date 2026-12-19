import os
import subprocess
from pathlib import Path

import pytest


HOOK = Path(__file__).resolve().parent.parent / ".githooks" / "pre-push"
PRE_COMMIT = HOOK.with_name("pre-commit")


def test_pre_commit_is_valid_shell():
    subprocess.run(["/bin/sh", "-n", str(PRE_COMMIT)], check=True)


@pytest.mark.parametrize("venv_exists", [True, False])
def test_pre_push_selects_project_python(tmp_path, venv_exists):
    repo = tmp_path / "repository with spaces"
    repo.mkdir()
    subprocess.run(["git", "init", "-q", str(repo)], check=True)
    bin_dir = tmp_path / "bin"
    bin_dir.mkdir()
    system_python = bin_dir / "python3"
    system_python.write_text('#!/bin/sh\nprintf "system %s\\n" "$*"\n')
    system_python.chmod(0o755)
    if venv_exists:
        venv_python = repo / ".venv" / "bin" / "python3"
        venv_python.parent.mkdir(parents=True)
        venv_python.write_text('#!/bin/sh\nprintf "venv %s\\n" "$*"\n')
        venv_python.chmod(0o755)
    env = {**os.environ, "PATH": f"{bin_dir}{os.pathsep}{os.environ['PATH']}"}
    ref = f"refs/heads/main {'1' * 40} refs/heads/main {'2' * 40}\n"
    result = subprocess.run(
        ["/bin/sh", str(HOOK)], cwd=repo, env=env, input=ref,
        text=True, capture_output=True, check=True,
    )
    assert result.stdout.strip() == f"{'venv' if venv_exists else 'system'} -m pytest -q"
