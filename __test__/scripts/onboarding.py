"""Run only on a disposable Linux runner with an isolated, unlocked Secret Service."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

import pexpect

assert os.getenv("GITHUB_ACTIONS") == "true" and os.getenv("RUNNER_OS") == "Linux"
assert "GARMIN_PERSONAL_API_KEY" not in os.environ
root = Path(__file__).resolve().parents[2]
version = os.environ["ONBOARD_VERSION"]
with tempfile.TemporaryDirectory(prefix="fresh install ") as work:
    os.chdir(work)
    env = dict(os.environ, CODEX_HOME=work + "/codex", npm_config_cache=work + "/cache")
    Path(env["CODEX_HOME"]).mkdir(mode=0o700)
    subprocess.run(["npm", "install", "-g", "--prefix", work, "--no-audit", "--no-fund",
                    "run-analyzer-mcp@" + version, "@openai/codex@0.180.0"], check=True, env=env)
    env["PATH"] = work + "/bin:" + env["PATH"]
    env["NODE_OPTIONS"] = "--import=" + (root / "__test__/scripts/offline-garmin.ts").as_uri()

    def prompt(args, message, answer, expected):
        child = pexpect.spawn("run-analyzer-mcp", args, env=env, timeout=30, encoding="utf8")
        child.expect_exact(message)
        child.sendline(answer)
        child.expect(pexpect.EOF)
        child.close()
        assert child.exitstatus == 0 and expected in child.before
        assert "synthetic-key" not in child.before

    prompt(["setup"], "Garmin Personal API key", "synthetic-key", "Key saved")
    prompt(["verify"], "Contact Garmin", "y", "Garmin connected")
    prompt(["connect", "codex"], "Add pace to codex", "y", "registered")
    config = subprocess.check_output(["codex", "mcp", "get", "pace", "--json"], env=env)
    assert b"synthetic-key" not in config
    launch = json.loads(config)["transport"]
    assert launch["type"] == "stdio" and not launch.get("env")
    subprocess.run([launch["command"], str(root / "__test__/scripts/first-call.ts"),
                    *launch["args"]], env=env, check=True)
    prompt(["logout"], "Remove Run Analyzer", "y", "unchanged")
    result = subprocess.run(["run-analyzer-mcp"], input=b"", capture_output=True, env=env)
    assert result.returncode != 0 and b"Missing Garmin key" in result.stderr
    print("npm install, setup, verify, Codex registration, synthetic MCP read and logout passed")
