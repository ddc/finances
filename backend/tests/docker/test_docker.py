import pytest
import shutil
import subprocess

pytestmark = pytest.mark.docker


class TestDockerLint:
    def test_hadolint_backend_dockerfile(self, project_root, docker_bin):
        dockerfile = project_root / "backend" / "Dockerfile"
        hadolint_config = project_root / ".hadolint.yml"
        cmd = [docker_bin, "run", "--rm", "-i"]
        if hadolint_config.exists():
            cmd += ["-v", f"{hadolint_config}:/.config/hadolint.yaml:ro"]
        cmd.append("hadolint/hadolint")
        result = subprocess.run(
            cmd,
            input=dockerfile.read_text(),
            capture_output=True,
            text=True,
            timeout=60,
        )
        assert result.returncode == 0, f"Hadolint errors:\n{result.stdout}"


class TestComposeConfig:
    def test_compose_config(self, project_root, compose_file, docker_bin):
        env_example = project_root / ".env.example"
        env_file = project_root / ".env"
        cleanup = False
        if not env_file.exists() and env_example.exists():
            shutil.copy(env_example, env_file)
            cleanup = True
        try:
            result = subprocess.run(
                [docker_bin, "compose", "-f", compose_file, "config", "--quiet"],
                cwd=project_root,
                capture_output=True,
                text=True,
                timeout=30,
            )
            assert result.returncode == 0, f"Compose config failed:\n{result.stderr}"
        finally:
            if cleanup:
                env_file.unlink(missing_ok=True)


class TestDockerfileStructure:
    def test_multistage_build(self, project_root):
        content = (project_root / "backend" / "Dockerfile").read_text()
        assert "AS python-base" in content, "Missing python-base stage"
        assert "FROM python-base AS builder" in content, "Missing builder stage derived from python-base"
        assert "AS final" in content, "Missing final stage"
        assert "COPY --from=builder" in content, (
            "Final stage must copy the venv from builder, not inherit its toolchain"
        )


class TestDockerBuild:
    def test_docker_build_base(self, docker_build):
        assert docker_build is not None


class TestDockerSmoke:
    def test_python_available(self, docker_build, docker_bin):
        result = subprocess.run(
            [docker_bin, "run", "--rm", docker_build, "python", "--version"],
            capture_output=True,
            text=True,
            timeout=30,
        )
        assert result.returncode == 0
        assert "3.15" in result.stdout

    def test_no_build_toolchain(self, docker_build, docker_bin):
        result = subprocess.run(
            [docker_bin, "run", "--rm", "--entrypoint", "sh", docker_build, "-c", "command -v gcc cc make || true"],
            capture_output=True,
            text=True,
            timeout=30,
        )
        assert not result.stdout.strip(), f"Build toolchain leaked into final image:\n{result.stdout}"

    def test_uv_not_in_final_image(self, docker_build, docker_bin):
        """uv stays in the build stage and gunicorn runs from the venv."""
        result = subprocess.run(
            [
                docker_bin,
                "run",
                "--rm",
                "--entrypoint",
                "sh",
                docker_build,
                "-c",
                "! command -v uv && /app/.venv/bin/gunicorn --version",
            ],
            capture_output=True,
            text=True,
            timeout=30,
        )
        assert result.returncode == 0, f"Unexpected uv or missing gunicorn:\n{result.stdout}{result.stderr}"
        assert "gunicorn" in result.stdout
